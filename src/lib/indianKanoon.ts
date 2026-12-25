import { extractCaseFromText } from './extract.ts';
import { estimateReadTime } from './readTime.ts';
import { CATEGORIES, type CaseRecord } from './types.ts';
import { buildWhatThisMeans } from './whatThisMeans.ts';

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
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    });
}

/**
 * Converts Indian Kanoon HTML fragments/documents into clean, safe plain text paragraphs.
 */
export function stripIkHtml(html: string, preserveBlocks = false): string {
  if (!html || typeof html !== 'string') return '';
  let text = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');

  if (preserveBlocks) {
    text = text
      .replace(/<\/?(?:p|div|h[1-6]|li|blockquote|section|article|tr|br)\b[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, ' ');
    return decodeHtmlEntities(text)
      .split(/\r?\n/)
      .map((line) => line.replace(/[ \t]+/g, ' ').trim())
      .filter(Boolean)
      .join('\n\n');
  }

  return decodeHtmlEntities(text.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function inferCategory(title: string, court: string, text: string): string {
  const hay = `${title} ${court} ${text.slice(0, 4000)}`.toLowerCase();
  if (/\b(?:ipc|i\.p\.c|cr\.?\s*p\.?\s*c|bns|bnss|bnssa|section\s+302|murder|bail|fir|acquittal|conviction|criminal)\b/.test(hay)) {
    return 'Criminal Law';
  }
  if (/\b(?:consumer\s+protection|medical\s+negligence|deficiency\s+in\s+service|ncdrc)\b/.test(hay)) {
    return 'Consumer Law';
  }
  if (/\b(?:divorce|maintenance|hindu\s+marriage|muslim\s+women|custody|matrimonial|alimony)\b/.test(hay)) {
    return 'Family Law';
  }
  if (/\b(?:property|land\s+acquisition|eviction|tenancy|ancestral|partition|lease)\b/.test(hay)) {
    return 'Property';
  }
  if (/\b(?:service\s+law|dismissal|termination|pension|disciplinary|public\s+employment)\b/.test(hay)) {
    return 'Service Law';
  }
  if (/\b(?:arbitration|insolvency|ibc|nclt|company\s+act|contract|commercial)\b/.test(hay)) {
    return 'Commercial Law';
  }
  if (/\b(?:article\s+(?:14|19|21|32|226)|writ\s+petition|fundamental\s+right|constitution)\b/.test(hay)) {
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
  numcites?: number;
  numcitedby?: number;
  citeList?: Array<{ tid?: number; title?: string }>;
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
          const title = stripIkHtml(d.title || '') || `Case #${tid}`;
          const headline = stripIkHtml(d.headline || '');
          const court = stripIkHtml(d.docsource || '') || 'Indian Court';
          const { year, formatted } = parsePublishDate(d.publishdate);
          const category = inferCategory(title, court, headline);
          const summary = headline || `${title} decided by ${court}${year ? ` (${year})` : ''}.`;

          return {
            s: `ik-${tid}`,
            t: title,
            c: category,
            y: year,
            d: formatted,
            n: d.citation ? stripIkHtml(d.citation) : `Indian Kanoon Doc #${tid}`,
            b: court,
            o: 'Open case to read full plain-language summary',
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

function buildFallbackNarrative(
  title: string,
  court: string,
  year: number,
  plainText: string
): Partial<CaseRecord> {
  const paras = plainText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 40);

  const trimWords = (s: string, maxWords: number) => {
    const words = s.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    if (words.length <= maxWords) return words.join(' ');
    return `${words.slice(0, maxWords).join(' ').replace(/[,;:\s]+$/, '')}.`;
  };

  const headBlock = paras.slice(0, 3).join(' ') || plainText.slice(0, 900);
  const midStart = Math.max(1, Math.floor(paras.length * 0.45));
  const midBlock = paras.slice(midStart, midStart + 3).join(' ') || headBlock;
  const tailBlock =
    paras.length >= 2 ? paras.slice(-3).join(' ') : plainText.slice(-900);

  const provMatches =
    plainText.match(
      /(?:Sections?|S\.|Articles?|Art\.)\s+\d+[A-Za-z0-9()\s,and-]{0,36}(?:I\.?P\.?C\.?|Cr\.?\s*P\.?\s*C\.?|CrPC|C\.?P\.?C\.?|BNS|BNSS|Constitution|Act)/gi
    ) || [];
  const provisions =
    Array.from(
      new Set(provMatches.map((m) => m.replace(/\s+/g, ' ').replace(/[.,;:\s]+$/, '').trim()))
    )
      .slice(0, 6)
      .join('; ') || 'Statutory & constitutional provisions cited in the judgment';

  const orderSentence =
    plainText.match(
      /[^.\n]*\b(?:appeal\s+(?:is\s+)?(?:allowed|dismissed|partly\s+allowed)|petition\s+(?:is\s+)?(?:allowed|dismissed|disposed\s+of)|ordered\s+accordingly)[^.\n]*\./i
    )?.[0] || `Judgment delivered by ${court} (${year}).`;

  return {
    o: trimWords(orderSentence, 16).replace(/\.$/, ''),
    l: provisions,
    sum: trimWords(`${title} (${year}, ${court}): ${orderSentence}`, 42),
    w: trimWords(headBlock, 115),
    r: trimWords(tailBlock, 115),
    i: trimWords(midBlock, 90),
    x:
      paras.length >= 4
        ? [
            ['Background & Issues', trimWords(headBlock, 130)],
            ['Court Reasoning', trimWords(midBlock, 130)],
            ['Operative Order', trimWords(tailBlock, 130)],
          ]
        : undefined,
  };
}

/**
 * Fetches an Indian Kanoon judgment by document ID (`tid`) and formats it
 * into a complete Take by Pleadings CaseRecord.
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
        `/doc/${tid}/?maxcites=5&maxcitedby=5`
      );
      if (!rawDoc || !rawDoc.doc) return null;

      const title = stripIkHtml(rawDoc.title || '') || `Case #${tid}`;
      const court = stripIkHtml(rawDoc.docsource || '') || 'Indian Court';
      const { year, formatted } = parsePublishDate(rawDoc.publishdate);
      const plainText = stripIkHtml(rawDoc.doc, true);
      if (plainText.length < 100) return null;

      let extractedData: Partial<CaseRecord> | null = null;
      try {
        const res = await extractCaseFromText(plainText);
        extractedData = res.data;
      } catch (err) {
        console.warn('IK extraction fallback triggered:', err);
      }

      const fallback = buildFallbackNarrative(title, court, year, plainText);
      const cleanCategory =
        extractedData?.c && CATEGORIES.includes(extractedData.c as any)
          ? extractedData.c
          : inferCategory(title, court, plainText);

      const bench =
        stripIkHtml(rawDoc.bench || '') ||
        (extractedData?.b && !/^high court \/ supreme court$/i.test(extractedData.b)
          ? extractedData.b
          : court);

      const citation =
        stripIkHtml(rawDoc.citation || '') ||
        extractedData?.n ||
        `Indian Kanoon Doc #${tid}`;

      const record: CaseRecord = {
        s: `ik-${tid}`,
        t: title,
        c: cleanCategory,
        y: year,
        d: formatted,
        n: citation,
        b: bench || court,
        o: extractedData?.o || fallback.o || 'Judgment Delivered',
        l:
          extractedData?.l && extractedData.l !== 'Not stated in the judgment'
            ? extractedData.l
            : fallback.l || '',
        k: extractedData?.k || `${cleanCategory}, ${court}, ${year}`,
        sum: extractedData?.sum || fallback.sum || '',
        catalog_blurb: extractedData?.sum || fallback.sum || '',
        w: extractedData?.w || fallback.w || '',
        r: extractedData?.r || fallback.r || '',
        i: extractedData?.i || fallback.i || '',
        x: extractedData?.x && extractedData.x.length > 0 ? extractedData.x : fallback.x,
        src: `https://indiankanoon.org/doc/${tid}/`,
        status: 'published',
        source_provider: 'indiankanoon',
        reviewed_by: 'Formatted via Take by Pleadings (Source: Indian Kanoon)',
        views: 0,
      };

      const wtm = buildWhatThisMeans(record);
      record.what_this_means = wtm;
      record.read_time = estimateReadTime(record);

      if (docCache.size > 200) {
        docCache.clear();
      }
      docCache.set(tid, { value: record, expiresAt: Date.now() + DOC_TTL_MS });
      return record;
    } finally {
      inFlightDocs.delete(tid);
    }
  })();

  inFlightDocs.set(tid, promise);
  return promise;
}
