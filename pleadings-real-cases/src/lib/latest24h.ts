import type { CaseRecord } from './types';

export const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export function getCaseUploadTimestampMs(c: Pick<CaseRecord, 'published_at' | 'created_at'>): number | null {
  const raw = c.published_at || c.created_at;
  if (!raw || typeof raw !== 'string') return null;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isWithinLast24Hours(
  c: Pick<CaseRecord, 'published_at' | 'created_at'>,
  nowMs: number = Date.now(),
): boolean {
  const ts = getCaseUploadTimestampMs(c);
  if (ts === null) return false;
  const age = nowMs - ts;
  return age >= -60_000 && age < TWENTY_FOUR_HOURS_MS;
}

export function filterLatest24hCases(cases: CaseRecord[], nowMs: number = Date.now()): CaseRecord[] {
  return cases
    .filter((c) => isWithinLast24Hours(c, nowMs))
    .sort((a, b) => (getCaseUploadTimestampMs(b) || 0) - (getCaseUploadTimestampMs(a) || 0));
}

export function buildLatest24hInitialState(cases: CaseRecord[]): {
  initialCases: CaseRecord[];
  initialNowMs: number;
} {
  const initialNowMs = Date.now();
  return {
    initialCases: filterLatest24hCases(cases, initialNowMs),
    initialNowMs,
  };
}

export function formatTimeRemaining24h(
  c: Pick<CaseRecord, 'published_at' | 'created_at'>,
  nowMs: number = Date.now(),
  lang: 'en' | 'hi' = 'en',
): string | null {
  const ts = getCaseUploadTimestampMs(c);
  if (ts === null) return null;
  const remainingMs = ts + TWENTY_FOUR_HOURS_MS - nowMs;
  if (remainingMs <= 0) return null;

  const totalMins = Math.max(1, Math.floor(remainingMs / 60_000));
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;

  if (lang === 'hi') {
    if (hours > 0) return `${hours} घंटे ${mins} मिनट बाद हटेगा`;
    return `${mins} मिनट बाद हटेगा`;
  }
  if (hours > 0) return `Expires in ${hours}h ${mins}m`;
  return `Expires in ${mins}m`;
}
