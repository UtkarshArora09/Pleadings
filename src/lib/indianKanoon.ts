import { extractCaseFromText } from './extract.ts';
import { estimateReadTime } from './readTime.ts';
import { CATEGORIES, type CaseRecord } from './types.ts';
import { buildWhatThisMeans, type WhatThisMeansBreakdown } from './whatThisMeans.ts';

const IK_API_HOST = 'https://api.indiankanoon.org';
const SEARCH_TTL_MS = 60 * 60 * 1000; // 1 hour
const DOC_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const REQUEST_TIMEOUT_MS = 15_000;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const searchCache = new Map<string, CacheEntry<CaseRecord[]>>();
const docCache = new Map<string, CacheEntry<CaseRecord>>();
const inFlightSearches = new Map<string, Promise<CaseRecord[]>>();
const inFlightDocs = new Map<string, Promise<CaseRecord | null>>();

function getApiToken(): string {
  return (process.env.INDIAN_KANOON_API_TOKEN || '').trim();
}

export function isIndianKanoonConfigured(): boolean {
  return getApiToken().length >= 8;
}

export function parseIndianKanoonSlug(slug: string): string | null {
  const match = slug.trim().match(/^ik-(\d{1,15})$/i);
  return match ? match[1] : null;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;|&bdquo;/gi, '"')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&sect;/gi, 'Section ')
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    });
}

function normalizeTypography(text: string): string {
  return text
    .replace(/[\u201e\u201f\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u00a0/g, ' ')
    .replace(/\[\s*cite[^\]]*\]/gi, '')
    .replace(/\bPage\s+\d+\s+of\s+\d+\b/gi, '')
    .replace(/\b[A-Z]{2,6}\d{8,}\b/g, '') // CNR numbers like CGHC010326422026
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/**
 * Converts Indian Kanoon HTML fragments/documents into clean, safe plain text paragraphs,
 * stripping hidden PDF page footers (`span.hidden_text`) and script/style elements.
 */
export function stripIkHtml(html: string, preserveBlocks = false): string {
  if (!html || typeof html !== 'string') return '';
  let text = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<span[^>]*class=["'][^"']*hidden_text[^"']*["'][^>]*>[\s\S]*?<\/span>/gi, ' ');

  if (preserveBlocks) {
    text = text
      .replace(/<\/?(?:p|div|h[1-6]|li|blockquote|section|article|tr|br|pre)\b[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, ' ');
    return decodeHtmlEntities(text)
      .split(/\r?\n/)
      .map((line) => normalizeTypography(line))
      .filter(Boolean)
      .join('\n\n');
  }

  return normalizeTypography(decodeHtmlEntities(text.replace(/<[^>]+>/g, ' ')));
}

function cleanIkTitle(rawTitle: string, tid: string): string {
  const cleaned = stripIkHtml(rawTitle || '')
    .replace(/\s+on\s+\d{1,2}\s+[A-Za-z]+,?\s+\d{4}\s*$/i, '')
    .replace(/\bvs\.?\b/gi, 'v.')
    .replace(/\bversus\b/gi, 'v.')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || `Case #${tid}`;
}

function cleanSearchSnippet(headlineHtml: string, title: string, court: string, year: number): string {
  let snippet = stripIkHtml(headlineHtml || '');
  // Strip repeated header metadata often echoed by Indian Kanoon search fragments
  snippet = snippet
    .replace(/^.*?(?:\b(?:Bench|Author)\s*:\s*[A-Za-z.\s,]+)+/i, ' ')
    .replace(/\b20\d{2}:[A-Z]{2,8}:\d+\b/g, ' ')
    .replace(/\b(?:NAFR|AFR|Digitally\s+signed\s+by(?:\s+[A-Z][A-Za-z]+){1,4})\b/gi, ' ')
    .replace(/\b[A-Z]{2,}(?:\s+[A-Z]{2,}){1,3}\s+(?:HIGH\s+COURT|Digitally)/g, ' ')
    .replace(/HIGH\s+COURT\s+OF\s+[A-Z\s]+?\b(?:AT\s+[A-Z]+\b)?/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Prefer the first substantive prose sentence if available
  const proseStart = snippet.search(/\b(?:The\s+(?:present|petitioner|appellant|applicant|respondent|case|facts)|Heard|Aggrieved\s+by|This\s+(?:petition|appeal|revision))/i);
  if (proseStart > 0) {
    snippet = snippet.slice(proseStart);
  }

  if (snippet.length < 35) {
    return `${title} — decided by ${court}${year ? ` (${year})` : ''}.`;
  }
  return snippet.length > 210 ? `${snippet.slice(0, 207).replace(/[,;:\s]+$/, '')}…` : snippet;
}

function inferCategory(
  title: string,
  court: string,
  text: string,
  cites: Array<{ title?: string }> = [],
  cats: Array<{ value?: string }> = []
): string {
  const citeTitles = cites.map((c) => c.title || '').join(' ');
  const catTags = cats.map((c) => c.value || '').join(' ');
  const hay = `${title} ${court} ${citeTitles} ${catTags} ${text.slice(0, 5000)}`.toLowerCase();

  if (
    /\b(?:family\s+courts?\s+act|divorce|maintenance|section\s+125\b|hindu\s+marriage|muslim\s+women|custody|matrimonial|alimony|domestic\s+violence)\b/.test(
      hay
    )
  ) {
    return 'Family Law';
  }
  if (
    /\b(?:armed\s+forces\s+tribunal|army\s+rules?|service\s+law|reinstatement|dismissal\s+from\s+service|termination|pension|disciplinary|public\s+employment|superannuation)\b/.test(
      hay
    )
  ) {
    return 'Service Law';
  }
  if (
    /\b(?:ipc|i\.p\.c|cr\.?\s*p\.?\s*c|bns|bnss|bnssa|section\s+302|murder|bail|fir|acquittal|conviction|penal\s+code|ndps|ni\s+act|138\b)\b/.test(
      hay
    )
  ) {
    return 'Criminal Law';
  }
  if (/\b(?:consumer\s+protection|medical\s+negligence|deficiency\s+in\s+service|ncdrc|scdrc)\b/.test(hay)) {
    return 'Consumer Law';
  }
  if (/\b(?:land\s+acquisition|eviction|tenancy|ancestral\s+property|partition|rent\s+control|lease|specific\s+relief|transfer\s+of\s+property)\b/.test(hay)) {
    return 'Property';
  }
  if (/\b(?:arbitration|insolvency|ibc|nclt|company\s+act|companies\s+act|contract\s+act|commercial\s+courts?)\b/.test(hay)) {
    return 'Commercial Law';
  }
  if (/\b(?:article\s+(?:14|19|21|32|226)|writ\s+petition|fundamental\s+right|constitution\s+of\s+india|constitutional)\b/.test(hay)) {
    return 'Constitutional Law';
  }
  return CATEGORIES.includes('Civil Law') ? 'Civil Law' : 'Constitutional Law';
}

function parsePublishDate(raw?: string): { year: number; formatted: string } {
  const fallbackYear = new Date().getFullYear();
  if (!raw || typeof raw !== 'string') {
    return { year: fallbackYear, formatted: String(fallbackYear) };
  }
  const parsed = Date.parse(raw);
  if (Number.isFinite(parsed)) {
    const dt = new Date(parsed);
    return {
      year: dt.getFullYear(),
      formatted: dt.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    };
  }
  const yearMatch = raw.match(/\b(19\d{2}|20\d{2})\b/);
  const y = yearMatch ? Number(yearMatch[1]) : fallbackYear;
  return { year: y, formatted: raw.trim() };
}

async function callIndianKanoonApi<T>(pathAndQuery: string): Promise<T | null> {
  const token = getApiToken();
  if (!token) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${IK_API_HOST}${pathAndQuery}`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Token ${token}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      console.warn(`Indian Kanoon API HTTP ${res.status} on ${pathAndQuery}`);
      return null;
    }

    const json = (await res.json()) as T & { errmsg?: string };
    if (json && typeof json === 'object' && typeof json.errmsg === 'string' && json.errmsg) {
      console.warn('Indian Kanoon API error:', json.errmsg);
      return null;
    }

    return json;
  } catch (err) {
    console.warn('Indian Kanoon API exception:', err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface IkSearchDoc {
  tid?: number | string;
  title?: string;
  headline?: string;
  docsource?: string;
  publishdate?: string;
  citation?: string;
  numcites?: number;
  numcitedby?: number;
}

interface IkSearchResponse {
  docs?: IkSearchDoc[];
}

interface IkDocResponse {
  tid?: number | string;
  title?: string;
  doc?: string;
  docsource?: string;
  publishdate?: string;
  citation?: string;
  bench?: string;
  author?: string;
  numcites?: number;
  numcitedby?: number;
  cats?: Array<{ value?: string; formInput?: string }>;
  cites?: Array<{ tid?: number; title?: string }>;
}

/**
 * Searches Indian Kanoon and returns website-styled CaseRecord previews.
 */
export async function searchIndianKanoon(rawQuery: string, pagenum = 0): Promise<CaseRecord[]> {
  const query = rawQuery.trim().replace(/\s+/g, ' ').slice(0, 140);
  if (query.length < 3 || !isIndianKanoonConfigured()) return [];

  const cacheKey = `${query.toLowerCase()}::${pagenum}`;
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const existingFlight = inFlightSearches.get(cacheKey);
  if (existingFlight) {
    return existingFlight;
  }

  const promise = (async () => {
    try {
      const data = await callIndianKanoonApi<IkSearchResponse>(
        `/search/?formInput=${encodeURIComponent(query)}&pagenum=${pagenum}`
      );
      const rawDocs = Array.isArray(data?.docs) ? data.docs : [];
      const mapped: CaseRecord[] = rawDocs
        .filter((d) => d && d.tid !== undefined && d.tid !== null)
        .slice(0, 8)
        .map((d) => {
          const tid = String(d.tid).replace(/\D/g, '');
          const title = cleanIkTitle(d.title || '', tid);
          const court = stripIkHtml(d.docsource || '') || 'Indian Court';
          const { year, formatted } = parsePublishDate(d.publishdate);
          const summary = cleanSearchSnippet(d.headline || '', title, court, year);
          const category = inferCategory(title, court, summary);

          return {
            s: `ik-${tid}`,
            t: title,
            c: category,
            y: year,
            d: formatted,
            n: d.citation ? stripIkHtml(d.citation) : `${court} (${year})`,
            b: court,
            court,
            o: 'Open case to read structured breakdown',
            l: '',
            k: query,
            sum: summary,
            catalog_blurb: summary,
            w: '',
            r: '',
            i: '',
            src: `https://indiankanoon.org/doc/${tid}/`,
            status: 'published',
            source_provider: 'indiankanoon',
            read_time: 3,
          };
        });

      if (searchCache.size > 400) {
        searchCache.clear();
      }
      searchCache.set(cacheKey, { value: mapped, expiresAt: Date.now() + SEARCH_TTL_MS });
      return mapped;
    } finally {
      inFlightSearches.delete(cacheKey);
    }
  })();

  inFlightSearches.set(cacheKey, promise);
  return promise;
}

/* =========================================================================
   Structured Indian Kanoon Document Parser & Pleadings Formatter
   ========================================================================= */

interface TaggedParagraph {
  role: string;
  text: string;
}

function isNoiseOrSignatureLine(text: string): boolean {
  const s = text.trim();
  if (s.length < 18) return true;
  if (/^(?:\*+|O\s*R\s*D\s*E\s*R|J\s*U\s*D\s*G\s*M\s*E\s*N\s*T|Sd\/-)$/i.test(s)) return true;
  if (/^(?:[A-Z][A-Z.\s]{1,30},\s*(?:C\.?\s*J\.?|J\.?)\s*){1,4}$/.test(s)) return true;
  if (/^(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}/i.test(s) && s.length < 48) {
    return true;
  }
  return false;
}

function cleanParagraphProse(raw: string): string {
  return raw
    .replace(/^\s*(?:\(?\d{1,3}\)?\.?|\[\d{1,3}\])\s+/, '') // Strip raw bullet/paragraph numbers at start
    .replace(/\s*\([A-Z][a-zA-Z.\s]{2,32}\)\s*(?:Chief\s+)?Justice(?:\s+[A-Z][a-zA-Z.\s]*)?\s*$/i, '') // Strip "(Ramesh Sinha) Chief Justice Kunal"
    .replace(/\s+(?:HON'BLE\s+)?(?:[A-Z][A-Z.\s]{1,28},\s*(?:C\.?\s*J\.?|J\.?)\s*)+$/g, '') // Strip trailing judge signatures
    .replace(/\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}\s*(?:['"]?[a-z]{1,2}['"]?)?\s*$/i, '')
    .replace(/\s+['"]?[a-z]{1,2}['"]?\s*$/i, (m) => (m.trim().length <= 4 && !/^(?:a|to|in|of|or|it|is|by|at|on|as)$/i.test(m.trim().replace(/['"]/g, '')) ? '' : m))
    .replace(/\s+/g, ' ')
    .trim();
}

function trimWords(input: string, maxWords: number): string {
  const words = input.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length <= maxWords) return words.join(' ');
  const slice = words.slice(0, maxWords).join(' ');
  // Find sentence-ending period (ignoring abbreviations like "No.", "Ors.", "v.", "30.05.")
  let lastSentenceEnd = -1;
  const rx = /(?<![A-Z][a-z]?)(?<!No|Ors|vs|Mr|Ms|Dr|St|\d)\.\s+/g;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(slice)) !== null) {
    lastSentenceEnd = m.index;
  }
  if (lastSentenceEnd > slice.length * 0.45) {
    return slice.slice(0, lastSentenceEnd + 1);
  }
  return `${slice.replace(/[,;:\s]+$/, '')}…`;
}

function extractIkHeaderMetadata(rawDoc: IkDocResponse, tid: string, year: number, court: string) {
  const html = rawDoc.doc || '';

  // 1. Bench extraction from IK's semantic tags before fallback to pre_1
  const benchTag = html.match(/<h3[^>]*class=["'][^"']*doc_bench[^"']*["'][^>]*>([\s\S]*?)<\/h3>/i)?.[1];
  const authorTag = html.match(/<h3[^>]*class=["'][^"']*doc_author[^"']*["'][^>]*>([\s\S]*?)<\/h3>/i)?.[1];
  const preBlock = html.match(/<pre[^>]*id=["']pre_1["'][^>]*>([\s\S]*?)<\/pre>/i)?.[1] || '';
  const preText = stripIkHtml(preBlock, true);

  let bench = stripIkHtml(rawDoc.bench || '')
    || stripIkHtml(benchTag || '').replace(/^Bench\s*:\s*/i, '').trim()
    || stripIkHtml(authorTag || '').replace(/^Author\s*:\s*/i, '').trim();

  if (!bench) {
    const coramMatch = preText.match(/CORAM:\s*\n+([^\n]+(?:\nHON['’]?BLE[^\n]+)*)/i);
    if (coramMatch) {
      bench = coramMatch[1]
        .replace(/HON['’]?BLE\s+(?:MR\.?|MS\.?|MRS\.?|DR\.?)?\s*JUSTICE\s+/gi, 'Justice ')
        .replace(/\n+/g, ', ')
        .trim();
    }
  } else {
    // Make bare judge names cleanly formatted: "Anil Kumar, J.R.Midha" -> "Justice Anil Kumar, Justice J.R. Midha"
    const judges = bench
      .split(/,\s*/)
      .map((j) =>
        j
          .trim()
          .replace(/\.([A-Za-z])/g, '. $1')
          .replace(/\s+/g, ' ')
      )
      .filter(Boolean)
      .map((j) => (/^justice\b/i.test(j) ? j : `Justice ${j}`));
    bench = judges.join(', ');
  }

  // 2. Citation & Case Number extraction (ONLY from doc_citations or pre_1 header — NEVER cited precedents in body!)
  const citTag = html.match(/<div[^>]*class=["'][^"']*doc_citations[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1];
  const rawCit = stripIkHtml(rawDoc.citation || '')
    || stripIkHtml(citTag || '').replace(/^Equivalent\s+citations?\s*:\s*/i, '').trim();

  const headerParts: string[] = [];
  if (rawCit) {
    headerParts.push(rawCit);
  } else {
    const neutralCit = preText.match(/\b20\d{2}:[A-Z]{2,8}:\d+\b/);
    if (neutralCit) headerParts.push(neutralCit[0]);

    const docketMatch = preText.match(
      /(?:W\.?\s*P\.?\s*\(?[A-Z]+\)?|CRR|Crl\.?\s*A\.?|Crl\.?\s*M\.?C\.?|Civil\s+Appeal|Criminal\s+Appeal|S\.?\s*L\.?\s*P\.?\s*\(?C\)?|LPA|RFA|FAO|OMP|CS\s*\([A-Z]+\)|O\.?A\.?)\s*No[s]?\.?\s*[\d/-]+(?:\s+of\s+\d{4})?/i
    );
    if (docketMatch) {
      headerParts.push(docketMatch[0].replace(/\s+/g, ' ').trim());
    }
  }

  const citation = headerParts.length > 0 ? Array.from(new Set(headerParts)).join('; ') : `${court} (${year}) · Doc #${tid}`;

  // 3. Key law / Statutory Provisions from IK `cites` list + body statutory scan
  const citeStatutes = (rawDoc.cites || [])
    .map((c) => normalizeTypography(c.title || ''))
    .filter((t) => /\b(?:Section|Article|Act|Code|Constitution|Rules?|Order|Regulation)\b/i.test(t) && !/\bvs\.?\b|\bv\.\b/i.test(t));

  return {
    bench: bench || court,
    citation,
    citeStatutes,
  };
}

function parseStructuredParagraphs(html: string): TaggedParagraph[] {
  const withoutPreAndHeaders = html
    .replace(/<h2[^>]*class=["'][^"']*doc_title[^"']*["'][^>]*>[\s\S]*?<\/h2>/gi, '')
    .replace(/<h3[^>]*class=["'][^"']*doc_(?:author|bench)[^"']*["'][^>]*>[\s\S]*?<\/h3>/gi, '')
    .replace(/<div[^>]*class=["'][^"']*doc_citations[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, '')
    .replace(/<pre[^>]*id=["']pre_1["'][^>]*>[\s\S]*?<\/pre>/gi, '');

  const blocks: TaggedParagraph[] = [];
  const pRegex = /<(p|blockquote)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  let m: RegExpExecArray | null;

  while ((m = pRegex.exec(withoutPreAndHeaders)) !== null) {
    const attrs = m[2] || '';
    const inner = m[3] || '';
    const dsMatch = attrs.match(/data-structure=["']([^"']+)["']/i);
    const role = (dsMatch ? dsMatch[1] : 'Other').trim();
    const text = cleanParagraphProse(stripIkHtml(inner, false));
    if (!text || isNoiseOrSignatureLine(text)) continue;
    blocks.push({ role, text });
  }

  // Fallback if IK doc doesn't wrap paragraphs in <p> tags
  if (blocks.length === 0) {
    const plain = stripIkHtml(withoutPreAndHeaders, true);
    for (const chunk of plain.split(/\n{2,}/)) {
      const cleaned = cleanParagraphProse(chunk);
      if (cleaned && !isNoiseOrSignatureLine(cleaned)) {
        blocks.push({ role: 'Other', text: cleaned });
      }
    }
  }

  return blocks;
}

function joinRoleParagraphs(blocks: TaggedParagraph[], roles: string[], maxItems = 4, fromEnd = false): string {
  const matched = blocks
    .filter((b) => roles.some((r) => b.role.toLowerCase() === r.toLowerCase()))
    .map((b) => b.text);
  const picked = fromEnd ? matched.slice(-maxItems) : matched.slice(0, maxItems);
  return picked.join(' ');
}

function capitalizeFirst(s: string): string {
  const clean = s.replace(/^["'\s,.;:]+/, '').replace(/["'\s]+$/, '');
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : '';
}

function synthesizeOutcomeSentence(conclusionText: string, court: string, year: number): string {
  const sentences = conclusionText
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (let i = sentences.length - 1; i >= 0; i--) {
    const s = sentences[i];
    if (/writ\s+petition\s+is\s+without\s+any\s+merit.*dismissed/i.test(s)) {
      return 'Writ petition dismissed; Tribunal order upheld';
    }
    if (/(?:revision|criminal\s+revision)[^.]*\b(?:devoid\s+of\s+merit|dismissed)/i.test(s)) {
      return 'Revision petition dismissed as devoid of merit';
    }
    const m = s.match(
      /^((?:The\s+)?(?:writ\s+petition|petition|appeal|revision|application|suit)[^.]*\b(?:is|stands|are)\s+(?:hereby\s+)?(?:dismissed|allowed|partly\s+allowed|disposed\s+of|rejected|quashed|set\s+aside)[^.]*)\.?$/i
    );
    if (m && m[1]) {
      return capitalizeFirst(trimWords(m[1], 14).replace(/[.]$/, ''));
    }
  }

  if (/dismissed/i.test(conclusionText)) return `Petition / appeal dismissed by ${court}`;
  if (/partly\s+allowed/i.test(conclusionText)) return `Allowed in part by ${court} (${year})`;
  if (/allowed/i.test(conclusionText)) return `Petition / appeal allowed by ${court}`;
  if (/disposed\s+of/i.test(conclusionText)) return `Disposed of by ${court} (${year})`;
  return `Decided by ${court} (${year})`;
}

function synthesizeImpactText(
  reasoningText: string,
  conclusionText: string,
  provisions: string,
  court: string
): string {
  const combined = `${reasoningText} ${conclusionText}`;
  const sentences = combined
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 35);

  const ruleSentences = sentences.filter((s) =>
    /\b(?:held\s+that|settled\s+law|principle|mandatory|jurisdiction|article\s+\d+|section\s+\d+|cannot\s+be|entitled\s+to|requirement|perversity|illegality|condone\s+delay|natural\s+justice|fundamental\s+right)\b/i.test(
      s
    )
  );

  if (ruleSentences.length > 0) {
    return trimWords(ruleSentences.slice(0, 2).join(' '), 90);
  }

  if (reasoningText) {
    return trimWords(reasoningText, 85);
  }

  const provNote =
    provisions && !/^Statutory/i.test(provisions) ? ` applying ${provisions}` : '';
  return `In this ruling, the ${court} applied the governing statutory framework${provNote} to determine whether relief was warranted on the established record.`;
}

function buildIkQuestion(
  disputeText: string,
  reasoningText: string,
  provisions: string,
  title: string
): string {
  const issueHay = `${disputeText} ${reasoningText}`;
  const directQ = issueHay.match(/[^.?!]{20,160}\?/);
  if (directQ) return directQ[0].trim();

  if (/delay|condon/i.test(issueHay) && /tribunal/i.test(issueHay)) {
    return 'Should the High Court interfere with a Tribunal order refusing to condone delay in challenging a service discharge?';
  }
  if (/maintenance|125\s*cr\.?p\.?c|family\s+courts/i.test(issueHay)) {
    return 'Was the Family Court justified in its order regarding maintenance and statutory support between the parties?';
  }
  if (/Article\s+226/i.test(issueHay) && /writ\s+petition/i.test(issueHay)) {
    return 'Did the impugned order suffer from any illegality, irregularity, or perversity warranting writ interference under Article 226?';
  }
  if (/quash|482|bail|fir/i.test(issueHay)) {
    return 'Was the Court justified in granting or refusing relief in relation to the criminal proceedings?';
  }
  const provClause = provisions && !/^Statutory/i.test(provisions) ? ` under ${provisions.split(';')[0]}` : '';
  return `What did the Court decide on the petitioner's legal challenge${provClause} in ${title}?`;
}

function buildIkDailyLifeTakeaway(
  outcome: string,
  category: string,
  disputeText: string,
  conclusionText: string
): string {
  const hay = `${outcome} ${disputeText} ${conclusionText}`.toLowerCase();
  if (/delay|limitation|condon/.test(hay) && /dismissed/.test(hay)) {
    return 'Administrative or service challenges must be filed within statutory time limits; unexplained delay can bar relief even under constitutional writ jurisdiction.';
  }
  if (category === 'Service Law') {
    return 'Courts review service and tribunal orders for clear procedural illegality or breach of statutory rules rather than re-weighing every factual finding.';
  }
  if (category === 'Family Law') {
    return 'Family and maintenance orders are evaluated against statutory duties of financial support, disclosure of income, and fairness to dependents.';
  }
  if (category === 'Criminal Law') {
    return 'Criminal remedies and procedural safeguards turn on statutory compliance, evidentiary record, and strict adherence to due process.';
  }
  return `This ${category.toLowerCase()} ruling clarifies how courts apply statutory requirements to the facts and why strict legal grounds are needed to overturn lower orders.`;
}

function buildStructuredIkCase(rawDoc: IkDocResponse, tid: string): CaseRecord | null {
  const title = cleanIkTitle(rawDoc.title || '', tid);
  const court = stripIkHtml(rawDoc.docsource || '') || 'Indian Court';
  const { year, formatted } = parsePublishDate(rawDoc.publishdate);
  const meta = extractIkHeaderMetadata(rawDoc, tid, year, court);
  const blocks = parseStructuredParagraphs(rawDoc.doc || '');

  const fullPlainText = blocks.map((b) => b.text).join('\n\n');
  if (fullPlainText.length < 100) return null;

  const category = inferCategory(title, court, fullPlainText, rawDoc.cites || [], rawDoc.cats || []);

  // Provisions: combine IK semantic cites + regex statute extraction from body, deduped by section number
  const regexProvs =
    fullPlainText.match(
      /(?:Sections?|Rule|Order|Articles?|Art\.)\s+\d+[A-Za-z0-9()\s,and-]{0,48}?(?:I\.?P\.?C\.?|Cr\.?\s*P\.?\s*C\.?|CrPC|C\.?P\.?C\.?|Bharatiya\s+Nagarik\s+Suraksha\s+Sanhita(?:,\s*\d{4})?|Bharatiya\s+Nyaya\s+Sanhita(?:,\s*\d{4})?|Bharatiya\s+Sakshya\s+Adhiniyam(?:,\s*\d{4})?|BNSS|BSA|BNS|Constitution(?:\s+of\s+India)?|Army\s+Rules?(?:,\s*\d{4})?|[A-Z][a-zA-Z\s]{3,32}\s+Act(?:,\s*\d{4})?)/gi
    ) || [];

  const dedupedProvs = new Map<string, string>();
  for (const rawProv of [
    ...meta.citeStatutes,
    ...regexProvs.map((p) => p.replace(/\s+/g, ' ').replace(/[.,;:\s]+$/, '').trim()),
  ]) {
    if (!rawProv || rawProv.length > 85) continue;
    const key = rawProv
      .toLowerCase()
      .replace(/\s+in\s+the\s+/g, ' ')
      .replace(/\s+of\s+the\s+/g, ' ')
      .replace(/\s+of\s+/g, ' ')
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 16);
    const existing = dedupedProvs.get(key);
    if (!existing || (rawProv.length > existing.length && !/\bin\s+The\b/i.test(rawProv))) {
      dedupedProvs.set(key, rawProv);
    }
  }
  const allProvisions =
    Array.from(dedupedProvs.values()).slice(0, 5).join('; ') ||
    'Statutory & constitutional provisions cited in judgment';

  // Extract rhetoric-tagged buckets cleanly
  let issueAndFacts = joinRoleParagraphs(blocks, ['Issue', 'Facts'], 5, false);
  if (!issueAndFacts) {
    issueAndFacts = blocks.slice(0, 3).map((b) => b.text).join(' ');
  }

  let conclusionText = joinRoleParagraphs(blocks, ['Conclusion'], 3, true);
  if (!conclusionText) {
    conclusionText = blocks.slice(-3).map((b) => b.text).join(' ');
  }

  const petArgs = joinRoleParagraphs(blocks, ['PetArg'], 4);
  const respArgs = joinRoleParagraphs(blocks, ['RespArg'], 4);
  const reasoningText = joinRoleParagraphs(blocks, ['CDisc', 'CDiscource', 'Analysis', 'Precedent', 'Section'], 5);

  const outcome = synthesizeOutcomeSentence(conclusionText, court, year);
  const whatHappened = trimWords(issueAndFacts, 110);
  const decision = trimWords(
    conclusionText.length >= 60 ? conclusionText : `${outcome}. ${reasoningText}`.trim(),
    115
  );
  const whyItMatters = synthesizeImpactText(reasoningText, conclusionText, allProvisions, court);

  // Build Deeper Dive sections strictly aligned to substantive parts present in the judgment
  const deepSections: [string, string][] = [];
  if (petArgs.length > 50) {
    deepSections.push(["Petitioner's Arguments", trimWords(petArgs, 130)]);
  }
  if (respArgs.length > 50) {
    deepSections.push(["Respondent's Arguments", trimWords(respArgs, 130)]);
  }
  if (reasoningText.length > 50) {
    deepSections.push(["Court's Reasoning & Analysis", trimWords(reasoningText, 140)]);
  }
  if ((rawDoc.cites || []).length > 0) {
    const citedList = (rawDoc.cites || [])
      .map((c) => normalizeTypography(c.title || ''))
      .filter(Boolean)
      .slice(0, 6)
      .join(' · ');
    if (citedList) {
      deepSections.push(['Cited Statutes & Precedents', citedList]);
    }
  }

  const breakdown: WhatThisMeansBreakdown = {
    facts: trimWords(whatHappened, 38),
    question: buildIkQuestion(whatHappened, reasoningText, allProvisions, title),
    decision: trimWords(decision, 42),
    dailyLife: buildIkDailyLifeTakeaway(outcome, category, whatHappened, conclusionText),
  };

  const summary = trimWords(`${title} (${year}, ${court}): ${outcome}.`, 40);

  const record: CaseRecord = {
    s: `ik-${tid}`,
    t: title,
    c: category,
    y: year,
    d: formatted,
    n: meta.citation,
    b: meta.bench,
    court,
    o: outcome,
    l: allProvisions,
    k: `${category}, ${court}, ${year}`,
    sum: summary,
    catalog_blurb: summary,
    w: whatHappened,
    r: decision,
    i: whyItMatters,
    what_this_means: breakdown,
    x: deepSections.length > 0 ? deepSections : undefined,
    src: `https://indiankanoon.org/doc/${tid}/`,
    status: 'published',
    source_provider: 'indiankanoon',
    reviewed_by: 'Formatted via Take by Pleadings (Source: Indian Kanoon)',
    views: 0,
  };

  record.read_time = estimateReadTime(record);
  return record;
}

/**
 * Fetches an Indian Kanoon judgment by document ID (`tid`) and formats it
 * into a complete Take by Pleadings CaseRecord mapped to every article heading.
 */
export async function getIndianKanoonCaseByTid(rawTid: string): Promise<CaseRecord | null> {
  const tid = rawTid.replace(/\D/g, '');
  if (!tid || tid.length > 15 || !isIndianKanoonConfigured()) return null;

  const cached = docCache.get(tid);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const existingFlight = inFlightDocs.get(tid);
  if (existingFlight) {
    return existingFlight;
  }

  const promise = (async (): Promise<CaseRecord | null> => {
    try {
      const rawDoc = await callIndianKanoonApi<IkDocResponse>(
        `/doc/${tid}/?maxcites=8&maxcitedby=5`
      );
      if (!rawDoc || !rawDoc.doc) return null;

      const structured = buildStructuredIkCase(rawDoc, tid);
      if (!structured) return null;

      // Upgrade prose with verified LLM extraction when ANTHROPIC_API_KEY or GEMINI_API_KEY is available
      if (process.env.ANTHROPIC_API_KEY || process.env.GEMINI_API_KEY) {
        try {
          const cleanBody = parseStructuredParagraphs(rawDoc.doc).map((b) => b.text).join('\n\n');
          const res = await extractCaseFromText(cleanBody);
          const ai = res.data;
          if (ai.w && ai.w.length > 40) structured.w = ai.w;
          if (ai.r && ai.r.length > 40) structured.r = ai.r;
          if (ai.i && ai.i.length > 30) structured.i = ai.i;
          if (ai.o && ai.o.length > 5 && !/^Disposed of$/i.test(ai.o)) structured.o = ai.o;
          if (ai.l && ai.l !== 'Not stated in the judgment') structured.l = ai.l;
          if (ai.sum) {
            structured.sum = ai.sum;
            structured.catalog_blurb = ai.sum;
          }
          if (ai.x && ai.x.length > 0) structured.x = ai.x;
          if (ai.c && CATEGORIES.includes(ai.c as any)) structured.c = ai.c;
          structured.what_this_means = buildWhatThisMeans(structured);
          structured.read_time = estimateReadTime(structured);
        } catch (err) {
          console.warn('IK AI upgrade skipped, using structured rhetorical parser:', err);
        }
      }

      if (docCache.size > 200) {
        docCache.clear();
      }
      docCache.set(tid, { value: structured, expiresAt: Date.now() + DOC_TTL_MS });
      return structured;
    } finally {
      inFlightDocs.delete(tid);
    }
  })();

  inFlightDocs.set(tid, promise);
  return promise;
}
