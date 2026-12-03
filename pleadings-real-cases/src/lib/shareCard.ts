import type { CaseRecord } from './types';

function cleanText(input?: string): string {
  return (input || '').replace(/\s+/g, ' ').trim();
}

export function trimAtBoundary(input: string, maxLen: number): string {
  const text = cleanText(input);
  if (!text || text.length <= maxLen) return text;

  const slice = text.slice(0, maxLen);

  const lastPeriod = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('? '), slice.lastIndexOf('! '));
  if (lastPeriod >= Math.floor(maxLen * 0.55)) {
    return slice.slice(0, lastPeriod + 1).trim();
  }

  const lastSpace = slice.lastIndexOf(' ');
  const trimmed = lastSpace > Math.floor(maxLen * 0.5) ? slice.slice(0, lastSpace) : slice;
  return `${trimmed.replace(/[,;:\-—]+$/, '').trim()}…`;
}

export function buildBriefHook(c: Pick<CaseRecord, 'catalog_blurb' | 'sum'>, maxLen = 130): string {
  const source = cleanText(c.catalog_blurb) || cleanText(c.sum);
  return trimAtBoundary(source, maxLen);
}

export function buildShortVerdict(outcome?: string, maxLen = 64): string {
  return trimAtBoundary(cleanText(outcome), maxLen);
}

export function buildShareTitle(c: Pick<CaseRecord, 't' | 'y'>): string {
  const title = cleanText(c.t);
  if (!c.y) return title;
  const yearStr = String(c.y);
  return title.includes(yearStr) ? title : `${title} (${yearStr})`;
}

/**
 * Generates an SEO-friendly page `<title>` such as:
 * "Maneka Gandhi case explained in simple words (1978) — Pleadings"
 */
export function buildSeoCaseTitle(c: Pick<CaseRecord, 't' | 'y'>): string {
  const full = cleanText(c.t);
  const vsMatch = full.match(/^(.+?)\s+(?:v\.?|vs\.?|versus)\s+(.+)$/i);
  let shortCaseName = full;

  if (vsMatch) {
    const petitioner = vsMatch[1].trim();
    const genericLead = /^(state(\s+of)?|union\s+of\s+india|directorate|commissioner|municipal|registrar|public\s+prosecutor|the\s+state|govt\.?|government)\b/i;
    if (!genericLead.test(petitioner) && petitioner.length >= 4 && petitioner.length <= 42) {
      shortCaseName = petitioner.replace(/\(Retd\.?\)/i, '').replace(/\s+/g, ' ').trim();
    }
  }

  const hasSimplePhrase = /explained in simple words/i.test(shortCaseName);
  const seoCore = hasSimplePhrase
    ? shortCaseName
    : `${shortCaseName} case explained in simple words`;

  return c.y ? `${seoCore} (${c.y}) — Pleadings` : `${seoCore} — Pleadings`;
}

export interface CaseShareCopy {
  title: string;
  seoTitle: string;
  headline: string;
  metaLine: string;
  brief: string;
  verdict: string;
  text: string;
  formatWithUrl: (url: string) => string;
  ogTitle: string;
  ogDescription: string;
}

export function buildCaseShareCopy(
  c: Pick<CaseRecord, 't' | 'y' | 'c' | 'o' | 'sum' | 'catalog_blurb'>,
  readTime: number,
  dailyTakeaway?: string,
): CaseShareCopy {
  const headline = buildShareTitle(c);
  const seoTitle = buildSeoCaseTitle(c);
  const verdict = buildShortVerdict(c.o, 62);
  const brief = buildBriefHook(c, 128);
  const meaningLine = dailyTakeaway ? trimAtBoundary(dailyTakeaway, 110) : '';

  const metaParts = [cleanText(c.c) || 'Landmark Judgment', `${readTime} min read`];
  if (verdict) metaParts.push(verdict);
  const metaLine = metaParts.join(' · ');

  const aboutPleadings =
    'Pleadings turns real Indian court judgments into clear, plain-language stories you can read in minutes. Understand what the court said and what it means for you.';

  const lines = [
    `⚖️ ${headline}`,
    '',
    aboutPleadings,
    '',
    '👉 Read full case:',
  ];

  const text = lines.join('\n');

  const ogDescription = [
    brief,
    meaningLine ? `What it means for you: ${meaningLine}` : verdict ? `Ruling: ${verdict}.` : '',
    `Read in ${readTime} min on Pleadings — tap to read the full case.`,
  ]
    .filter(Boolean)
    .join(' ');

  return {
    title: seoTitle,
    seoTitle,
    headline,
    metaLine,
    brief,
    verdict,
    text,
    formatWithUrl: (url: string) => `${text}\n${url}`,
    ogTitle: `${headline} — Case Explained | Pleadings`,
    ogDescription: trimAtBoundary(ogDescription, 195),
  };
}
