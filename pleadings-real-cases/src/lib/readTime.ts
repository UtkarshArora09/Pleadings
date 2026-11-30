import type { CaseRecord } from './types.ts';

export function estimateReadTime(c: CaseRecord): number {
  const deepDiveText = (c.x || []).map((section) => section[1] || '').join(' ');
  const totalWords = `${c.sum || ''} ${c.w || ''} ${c.r || ''} ${c.i || ''} ${deepDiveText}`.trim().split(/\s+/).length;
  return Math.max(2, Math.round(totalWords / 110) + 1);
}
