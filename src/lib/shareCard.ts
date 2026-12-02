import type { CaseRecord } from './types';

function cleanText(input?: string): string {
  return (input || '').replace(/\s+/g, ' ').trim();
}

export function trimAtBoundary(input: string, maxLen: number): string {
  const text = cleanText(input);
  if (!text || text.length <= maxLen) return text;

  const slice = text.slice(0, maxLen);

  // Prefer ending at a clean sentence boundary if reasonably long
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

export interface CaseShareCopy {
  title: string;
  headline: string;
  metaLine: string;
  brief: string;
  verdict: string;
  /** Concise ad-style brief + CTA (without raw URL, ideal for Web Share API `text`). */
  text: string;
  /** Full formatted message including the clickable URL (ideal for WhatsApp & clipboard). */
  formatWithUrl: (url: string) => string;
  ogTitle: string;
  ogDescription: string;
}

export function buildCaseShareCopy(
  c: Pick<CaseRecord, 't' | 'y' | 'c' | 'o' | 'sum' | 'catalog_blurb'>,
  readTime: number,
): CaseShareCopy {
  const headline = buildShareTitle(c);
  const verdict = buildShortVerdict(c.o, 62);
  const brief = buildBriefHook(c, 128);

  const metaParts = [cleanText(c.c) || 'Landmark Judgment', `${readTime} min read`];
  if (verdict) metaParts.push(verdict);
  const metaLine = metaParts.join(' · ');

  const text = [
    `⚖️ ${headline}`,
    metaLine,
    '',
    brief,
    '',
    '👉 Click to read full case:',
  ]
    .filter((line, idx, arr) => !(line === '' && (idx === 0 || arr[idx - 1] === '')))
    .join('\n');

  const ogDescription = [
    brief,
    verdict ? `Ruling: ${verdict}.` : '',
    `Read the plain-English breakdown in ${readTime} min — tap to see the full case.`,
  ]
    .filter(Boolean)
    .join(' ');

  return {
    title: `${c.t} — Pleadings`,
    headline,
    metaLine,
    brief,
    verdict,
    text,
    formatWithUrl: (url: string) => `${text}\n${url}`,
    ogTitle: `${headline} · ${cleanText(c.c) || 'Pleadings'}`,
    ogDescription: trimAtBoundary(ogDescription, 195),
  };
}
