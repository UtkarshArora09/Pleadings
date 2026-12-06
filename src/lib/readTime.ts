import type { CaseRecord } from './types.ts';

export function estimateReadTime(c: CaseRecord): number {
  if (typeof c.read_time === 'number' && c.read_time > 0) {
    return c.read_time;
  }
  const deepDiveText = (c.x || []).map((section) => section[1] || '').join(' ');
  const totalWords = `${c.sum || ''} ${c.w || ''} ${c.r || ''} ${c.i || ''} ${deepDiveText}`.trim().split(/\s+/).length;
  return Math.max(2, Math.round(totalWords / 110) + 1);
}

/** Strips heavy audit, timeline, and deep-dive payloads while keeping list, search, and read-time data intact. */
export function toCaseSummary(c: CaseRecord): CaseRecord {
  const readTime = estimateReadTime(c);
  return {
    ...c,
    read_time: readTime,
    img2: '',
    cap: '',
    x: [],
    timeline: undefined,
    what_this_means: undefined,
    evidence: null,
    report: null,
  };
}
