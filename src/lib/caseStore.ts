import { unstable_cache } from 'next/cache';
import type { CaseRecord } from './types.ts';
import { INITIAL_CASES } from './initialCases.ts';
import { toCaseSummary } from './readTime.ts';
import { getIndianKanoonCaseByTid, parseIndianKanoonSlug } from './indianKanoon.ts';
import {
  isSupabaseConfigured,
  fetchCasesFromSupabase,
  fetchCaseBySlugFromSupabase,
  upsertCaseToSupabase,
  deleteCaseFromSupabase,
  incrementCaseViewsAtomicInSupabase,
  getCaseViewsFromSupabase,
} from './supabase.ts';

const MEMORY_FRESH_TTL_MS = 60_000;
const MEMORY_STALE_TTL_MS = 300_000;

let inMemoryStore: CaseRecord[] = [...INITIAL_CASES];
let hasSyncedRemote = false;
let lastSyncedAt = 0;
let inFlightSync: Promise<void> | null = null;
const inFlightSlugMap = new Map<string, Promise<CaseRecord | null>>();
const deletedSlugsMemory = new Set<string>();
const INITIAL_SLUG_SET = new Set(INITIAL_CASES.map((c) => c.s.toLowerCase()));

const getCachedRemoteCases = unstable_cache(
  async () => fetchCasesFromSupabase(),
  ['supabase-all-cases-v1'],
  { revalidate: 60, tags: ['cases'] }
);

function getCachedRemoteCaseBySlug(normalizedSlug: string): Promise<CaseRecord | null> {
  return unstable_cache(
    async () => fetchCaseBySlugFromSupabase(normalizedSlug),
    ['supabase-case-by-slug-v1', normalizedSlug],
    { revalidate: 120, tags: ['cases', `case:${normalizedSlug}`] }
  )();
}

function mergeRemoteCases(dbCases: CaseRecord[]) {
  const dbSlugSet = new Set(dbCases.map((c) => c.s.toLowerCase()));
  const archivedSlugs = new Set(
    dbCases.filter((c) => c.status === 'archived').map((c) => c.s.toLowerCase())
  );

  const activeDbCases = dbCases.filter(
    (c) => c.status !== 'archived' && !deletedSlugsMemory.has(c.s.toLowerCase())
  );

  const remainingSeeds = INITIAL_CASES.filter((c) => {
    const low = c.s.toLowerCase();
    return !dbSlugSet.has(low) && !archivedSlugs.has(low) && !deletedSlugsMemory.has(low);
  });

  inMemoryStore = [...activeDbCases, ...remainingSeeds];
  hasSyncedRemote = true;
  lastSyncedAt = Date.now();
}

async function syncAllWithSupabase(bypassCache = false): Promise<void> {
  if (!isSupabaseConfigured()) return;
  if (inFlightSync && !bypassCache) {
    return inFlightSync;
  }

  const run = (async () => {
    try {
      const dbCases = bypassCache
        ? await fetchCasesFromSupabase()
        : await getCachedRemoteCases();
      mergeRemoteCases(dbCases);
    } catch (err) {
      console.warn('CaseStore sync exception:', err);
    } finally {
      inFlightSync = null;
    }
  })();

  if (!bypassCache) {
    inFlightSync = run;
  }
  return run;
}

export const CaseStore = {
  invalidateCache() {
    hasSyncedRemote = false;
    lastSyncedAt = 0;
  },

  async getAll(publishedOnly = false, bypassCache = false): Promise<CaseRecord[]> {
    if (isSupabaseConfigured()) {
      const ageMs = Date.now() - lastSyncedAt;
      if (bypassCache || !hasSyncedRemote) {
        await syncAllWithSupabase(bypassCache);
      } else if (ageMs >= MEMORY_STALE_TTL_MS) {
        await syncAllWithSupabase(false);
      } else if (ageMs >= MEMORY_FRESH_TTL_MS) {
        void syncAllWithSupabase(false);
      }
    }

    const visible = inMemoryStore.filter(
      (c) => c.status !== 'archived' && !deletedSlugsMemory.has(c.s.toLowerCase())
    );

    if (publishedOnly) {
      return visible.filter((c) => c.status === 'published');
    }
    return visible;
  },

  async getBySlug(slug: string, publishedOnly = false, bypassCache = false): Promise<CaseRecord | null> {
    const normalized = slug.trim().toLowerCase();
    if (!normalized || deletedSlugsMemory.has(normalized)) return null;

    const ikTid = parseIndianKanoonSlug(normalized);
    if (ikTid) {
      return getIndianKanoonCaseByTid(ikTid);
    }

    if (!bypassCache && hasSyncedRemote && Date.now() - lastSyncedAt < MEMORY_FRESH_TTL_MS) {
      const memHit = inMemoryStore.find(
        (c) => c.s.toLowerCase() === normalized && c.status !== 'archived'
      );
      if (memHit) {
        if (publishedOnly && memHit.status !== 'published') return null;
        return memHit;
      }
    }

    if (isSupabaseConfigured()) {
      const existingFlight = !bypassCache ? inFlightSlugMap.get(normalized) : undefined;
      const promise =
        existingFlight ||
        (async () => {
          try {
            const remote = bypassCache
              ? await fetchCaseBySlugFromSupabase(normalized)
              : await getCachedRemoteCaseBySlug(normalized);

            if (remote) {
              if (remote.status === 'archived') {
                inMemoryStore = inMemoryStore.filter((c) => c.s.toLowerCase() !== normalized);
                return null;
              }
              const idx = inMemoryStore.findIndex((c) => c.s.toLowerCase() === normalized);
              if (idx >= 0) {
                inMemoryStore[idx] = remote;
              } else {
                inMemoryStore.unshift(remote);
              }
              return remote;
            }

            const seedFallback = INITIAL_CASES.find((c) => c.s.toLowerCase() === normalized);
            if (seedFallback) {
              return seedFallback;
            }
            inMemoryStore = inMemoryStore.filter((c) => c.s.toLowerCase() !== normalized);
            return null;
          } catch (err) {
            console.warn('CaseStore remote getBySlug warning:', err);
            const fallback = inMemoryStore.find(
              (c) => c.s.toLowerCase() === normalized && c.status !== 'archived'
            );
            return fallback || null;
          } finally {
            inFlightSlugMap.delete(normalized);
          }
        })();

      if (!existingFlight && !bypassCache) {
        inFlightSlugMap.set(normalized, promise);
      }

      const resolved = await promise;
      if (!resolved) return null;
      if (publishedOnly && resolved.status !== 'published') return null;
      return resolved;
    }

    const found = inMemoryStore.find((c) => c.s.toLowerCase() === normalized && c.status !== 'archived');
    if (found) {
      if (publishedOnly && found.status !== 'published') return null;
      return found;
    }

    return null;
  },

  async create(record: Partial<CaseRecord>): Promise<CaseRecord> {
    const slug = (record.s || record.t || 'case')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || `case-${Date.now()}`;

    await this.getAll(false);
    let uniqueSlug = slug;
    let counter = 2;
    while (inMemoryStore.some((c) => c.s === uniqueSlug)) {
      uniqueSlug = `${slug}-${counter++}`;
    }

    const newCase: CaseRecord = {
      s: uniqueSlug,
      t: record.t || 'Untitled Case',
      c: record.c || 'Constitutional Law',
      y: Number(record.y) || new Date().getFullYear(),
      d: record.d || new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      n: record.n || 'Citation Pending',
      b: record.b || 'Supreme Court of India',
      o: record.o || 'Disposed of',
      l: record.l || 'Statutory provisions',
      k: record.k || '',
      sum: record.sum || '',
      w: record.w || '',
      r: record.r || '',
      i: record.i || '',
      what_this_means: record.what_this_means,
      p: record.p || 99,
      src: record.src || '',
      cap: record.cap || '',
      x: record.x || [],
      img: record.img || '',
      img2: record.img2 || '',
      timeline: record.timeline,
      catalog_blurb: record.catalog_blurb || record.sum || '',
      status: record.status || 'draft',
      latest_mode: record.latest_mode,
      latest_added_at:
        record.latest_added_at ||
        (record.latest_mode === '24h' || record.latest_mode === 'pinned'
          ? new Date().toISOString()
          : undefined),
      latest_expires_at:
        record.latest_expires_at ||
        (record.latest_mode === '24h'
          ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
          : undefined),
      reviewed_by: 'Pleadings Legal Team',
      evidence: record.evidence || null,
      report: record.report || null,
      views: typeof record.views === 'number' ? record.views : 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      published_at: record.status === 'published' ? new Date().toISOString() : undefined,
    };

    if (isSupabaseConfigured()) {
      await upsertCaseToSupabase(newCase);
    }

    deletedSlugsMemory.delete(uniqueSlug.toLowerCase());
    inMemoryStore.unshift(newCase);
    lastSyncedAt = Date.now();

    return newCase;
  },

  async update(slug: string, updates: Partial<CaseRecord>): Promise<CaseRecord | null> {
    const existing = await this.getBySlug(slug, false, true);
    if (!existing) return null;

    const nextStatus = updates.status ?? existing.status;
    const becamePublished = nextStatus === 'published' && existing.status !== 'published';
    const resolvedPublishedAt =
      updates.published_at ||
      existing.published_at ||
      (becamePublished ? new Date().toISOString() : undefined);

    const nextLatestMode = updates.latest_mode !== undefined ? updates.latest_mode : existing.latest_mode;
    let nextLatestAddedAt = updates.latest_added_at !== undefined ? updates.latest_added_at : existing.latest_added_at;
    let nextLatestExpiresAt =
      updates.latest_expires_at !== undefined ? updates.latest_expires_at : existing.latest_expires_at;

    if (nextLatestMode === '24h') {
      if (!nextLatestAddedAt) {
        nextLatestAddedAt = new Date().toISOString();
      }
      if (!nextLatestExpiresAt) {
        const addedMs = Date.parse(nextLatestAddedAt);
        nextLatestExpiresAt = new Date((Number.isFinite(addedMs) ? addedMs : Date.now()) + 24 * 60 * 60 * 1000).toISOString();
      }
    } else if (nextLatestMode === 'pinned') {
      if (!nextLatestAddedAt) nextLatestAddedAt = new Date().toISOString();
      nextLatestExpiresAt = undefined;
    } else if (nextLatestMode === 'excluded') {
      nextLatestExpiresAt = undefined;
    }

    const updated: CaseRecord = {
      ...existing,
      ...updates,
      s: existing.s, // slug remains stable
      published_at: resolvedPublishedAt,
      latest_mode: nextLatestMode,
      latest_added_at: nextLatestAddedAt,
      latest_expires_at: nextLatestExpiresAt,
      reviewed_by: 'Pleadings Legal Team',
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      await upsertCaseToSupabase(updated);
    }

    const idx = inMemoryStore.findIndex((c) => c.s === existing.s);
    if (idx >= 0) {
      inMemoryStore[idx] = updated;
    } else {
      inMemoryStore.unshift(updated);
    }
    lastSyncedAt = Date.now();

    return updated;
  },

  async publish(slug: string, _reviewedBy = 'Pleadings Legal Team'): Promise<CaseRecord | null> {
    const existing = await this.getBySlug(slug, false, true);
    const nowIso = new Date().toISOString();
    const publishedAt =
      existing?.published_at ||
      (existing && existing.status !== 'published' ? nowIso : existing?.created_at || nowIso);

    return this.update(slug, {
      status: 'published',
      reviewed_by: 'Pleadings Legal Team',
      published_at: publishedAt,
    });
  },

  async unpublish(slug: string): Promise<CaseRecord | null> {
    return this.update(slug, {
      status: 'draft',
      reviewed_by: 'Pleadings Legal Team',
    });
  },

  async delete(slug: string): Promise<boolean> {
    const normalized = slug.trim().toLowerCase();
    if (!normalized) return false;

    const seedItem = INITIAL_CASES.find((c) => c.s.toLowerCase() === normalized);

    if (isSupabaseConfigured()) {
      if (INITIAL_SLUG_SET.has(normalized) && seedItem) {
        // Store ARCHIVED tombstone so pre-seeded initial cases never come back on other lambdas
        await upsertCaseToSupabase({
          ...seedItem,
          s: seedItem.s,
          status: 'archived',
        });
      } else {
        await deleteCaseFromSupabase(normalized);
      }
    }

    deletedSlugsMemory.add(normalized);
    inMemoryStore = inMemoryStore.filter((c) => c.s.toLowerCase() !== normalized);
    lastSyncedAt = Date.now();

    return true;
  },

  async recordView(slug: string): Promise<number> {
    const normalized = slug.trim().toLowerCase();
    if (parseIndianKanoonSlug(normalized)) return 0;
    let currentViews = 0;

    const found = inMemoryStore.find((c) => c.s.toLowerCase() === normalized);
    if (found) {
      found.views = (found.views || 0) + 1;
      currentViews = found.views;
    }

    if (isSupabaseConfigured()) {
      try {
        const next = await incrementCaseViewsAtomicInSupabase(normalized);
        if (typeof next === 'number') {
          currentViews = next;
          if (found) found.views = next;
        }
      } catch (err) {
        console.warn('Error recording view in Supabase:', err);
      }
    }

    return currentViews;
  },

  async getViews(slug: string): Promise<number> {
    const normalized = slug.trim().toLowerCase();
    if (parseIndianKanoonSlug(normalized)) return 0;
    const found = inMemoryStore.find((c) => c.s.toLowerCase() === normalized);
    if (found && typeof found.views === 'number') return found.views;

    if (isSupabaseConfigured()) {
      try {
        return await getCaseViewsFromSupabase(normalized);
      } catch {}
    }
    return 0;
  },
};

export const caseStore = {
  getAllCases: () => CaseStore.getAll(false, true),
  getPublishedCases: () => CaseStore.getAll(true, false),
  getPublishedSummaries: async () => (await CaseStore.getAll(true, false)).map(toCaseSummary),
  getCaseBySlug: (slug: string) => CaseStore.getBySlug(slug, false, false),
  getAdminCaseBySlug: (slug: string) => CaseStore.getBySlug(slug, false, true),
  saveCase: async (c: Partial<CaseRecord>) => {
    if (c.s) {
      const existing = await CaseStore.getBySlug(c.s, false, true);
      if (existing) {
        return CaseStore.update(c.s, c);
      }
    }
    return CaseStore.create(c);
  },
  deleteCase: (slug: string) => CaseStore.delete(slug),
  publishCase: (slug: string, reviewedBy: string) => CaseStore.publish(slug, reviewedBy),
  unpublishCase: (slug: string) => CaseStore.unpublish(slug),
  recordView: (slug: string) => CaseStore.recordView(slug),
  getViews: (slug: string) => CaseStore.getViews(slug),
  invalidateCache: () => CaseStore.invalidateCache(),
};
