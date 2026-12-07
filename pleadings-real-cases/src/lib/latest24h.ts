import type { CaseRecord, LatestMode } from './types';

export const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export function getCurrentTimestampMs(): number {
  return Date.now();
}

export function buildLatestWindowMeta(
  mode: LatestMode | undefined,
  existingAddedAt?: string,
): {
  latest_mode: LatestMode | undefined;
  latest_added_at: string | undefined;
  latest_expires_at: string | undefined;
} {
  if (!mode) {
    return {
      latest_mode: undefined,
      latest_added_at: existingAddedAt,
      latest_expires_at: undefined,
    };
  }
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  if (mode === '24h') {
    return {
      latest_mode: '24h',
      latest_added_at: nowIso,
      latest_expires_at: new Date(now + TWENTY_FOUR_HOURS_MS).toISOString(),
    };
  }
  if (mode === 'pinned') {
    return {
      latest_mode: 'pinned',
      latest_added_at: existingAddedAt || nowIso,
      latest_expires_at: undefined,
    };
  }
  return {
    latest_mode: 'excluded',
    latest_added_at: existingAddedAt,
    latest_expires_at: undefined,
  };
}

export function getCaseUploadTimestampMs(
  c: Pick<CaseRecord, 'latest_added_at' | 'published_at' | 'created_at'>
): number | null {
  const raw = c.latest_added_at || c.published_at || c.created_at;
  if (!raw || typeof raw !== 'string') return null;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export function getCaseLatestExpiryMs(
  c: Pick<CaseRecord, 'latest_mode' | 'latest_expires_at' | 'latest_added_at' | 'published_at' | 'created_at'>
): number | null {
  if (c.latest_mode === 'excluded' || c.latest_mode === 'pinned') return null;
  if (c.latest_expires_at) {
    const parsed = Date.parse(c.latest_expires_at);
    if (Number.isFinite(parsed)) return parsed;
  }
  const baseTs = getCaseUploadTimestampMs(c);
  return baseTs !== null ? baseTs + TWENTY_FOUR_HOURS_MS : null;
}

export function isWithinLast24Hours(
  c: Pick<CaseRecord, 'latest_mode' | 'latest_expires_at' | 'latest_added_at' | 'published_at' | 'created_at'>,
  nowMs: number = Date.now(),
): boolean {
  if (c.latest_mode === 'excluded') return false;
  if (c.latest_mode === 'pinned') return true;

  if (c.latest_mode === '24h') {
    const expiryMs = getCaseLatestExpiryMs(c);
    if (expiryMs === null) return false;
    return expiryMs > nowMs;
  }

  // Legacy fallback if latest_mode was not explicitly set
  const ts = getCaseUploadTimestampMs(c);
  if (ts === null) return false;
  const age = nowMs - ts;
  return age >= -60_000 && age < TWENTY_FOUR_HOURS_MS;
}

export function filterLatest24hCases(cases: CaseRecord[], nowMs: number = Date.now()): CaseRecord[] {
  return cases
    .filter((c) => isWithinLast24Hours(c, nowMs))
    .sort((a, b) => {
      // Pinned curated cases appear cleanly at top alongside newest 24h uploads
      const aPin = a.latest_mode === 'pinned' ? 1 : 0;
      const bPin = b.latest_mode === 'pinned' ? 1 : 0;
      if (aPin !== bPin && (getCaseUploadTimestampMs(b) || 0) === (getCaseUploadTimestampMs(a) || 0)) {
        return bPin - aPin;
      }
      return (getCaseUploadTimestampMs(b) || 0) - (getCaseUploadTimestampMs(a) || 0);
    });
}

export function selectHomepageLatestCases(
  cases: CaseRecord[],
  nowMs: number = Date.now(),
  limit = 6,
): CaseRecord[] {
  const curatedActive = filterLatest24hCases(cases, nowMs);
  const pickedSlugs = new Set(curatedActive.map((c) => c.s));
  const fallbackPool = cases
    .filter((c) => !pickedSlugs.has(c.s) && c.latest_mode !== 'excluded')
    .sort((a, b) => (b.y || 0) - (a.y || 0));

  return [...curatedActive, ...fallbackPool].slice(0, limit);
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
  c: Pick<CaseRecord, 'latest_mode' | 'latest_expires_at' | 'latest_added_at' | 'published_at' | 'created_at'>,
  nowMs: number = Date.now(),
  lang: 'en' | 'hi' = 'en',
): string | null {
  if (c.latest_mode === 'excluded') return null;
  if (c.latest_mode === 'pinned') return null;

  const expiryMs = getCaseLatestExpiryMs(c);
  if (expiryMs === null) return null;
  const remainingMs = expiryMs - nowMs;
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
