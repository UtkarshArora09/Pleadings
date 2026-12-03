import type { CaseRecord } from './types.ts';
import { INITIAL_CASES } from './initialCases.ts';
import {
  isSupabaseConfigured,
  fetchCasesFromSupabase,
  fetchCaseBySlugFromSupabase,
  upsertCaseToSupabase,
  deleteCaseFromSupabase,
  incrementCaseViewsAtomicInSupabase,
  getCaseViewsFromSupabase,
} from './supabase.ts';

let inMemoryStore: CaseRecord[] = [...INITIAL_CASES];
const deletedSlugsMemory = new Set<string>();
const INITIAL_SLUG_SET = new Set(INITIAL_CASES.map((c) => c.s.toLowerCase()));

export const CaseStore = {
  async getAll(publishedOnly = false): Promise<CaseRecord[]> {
    if (isSupabaseConfigured()) {
      try {
        const dbCases = await fetchCasesFromSupabase();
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
      } catch (err) {
        console.warn('CaseStore sync exception:', err);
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

  async getBySlug(slug: string, publishedOnly = false): Promise<CaseRecord | null> {
    const normalized = slug.trim().toLowerCase();
    if (!normalized || deletedSlugsMemory.has(normalized)) return null;

    // Always query authoritative Supabase first across serverless instances
    if (isSupabaseConfigured()) {
      try {
        const remote = await fetchCaseBySlugFromSupabase(normalized);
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
          if (publishedOnly && remote.status !== 'published') return null;
          return remote;
        }

        // Not present in Supabase: only return if it is an un-deleted pre-seeded case
        const seedFallback = INITIAL_CASES.find((c) => c.s.toLowerCase() === normalized);
        if (seedFallback) {
          if (publishedOnly && seedFallback.status !== 'published') return null;
          return seedFallback;
        }
        // Clean stale entry from local cache if deleted on another lambda
        inMemoryStore = inMemoryStore.filter((c) => c.s.toLowerCase() !== normalized);
        return null;
      } catch (err) {
        console.warn('CaseStore remote getBySlug warning:', err);
      }
    }

    // Fallback when Supabase is not configured (local mock mode)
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

    return newCase;
  },

  async update(slug: string, updates: Partial<CaseRecord>): Promise<CaseRecord | null> {
    const existing = await this.getBySlug(slug);
    if (!existing) return null;

    const nextStatus = updates.status ?? existing.status;
    const becamePublished = nextStatus === 'published' && existing.status !== 'published';
    const resolvedPublishedAt =
      updates.published_at ||
      existing.published_at ||
      (becamePublished ? new Date().toISOString() : undefined);

    const updated: CaseRecord = {
      ...existing,
      ...updates,
      s: existing.s, // slug remains stable
      published_at: resolvedPublishedAt,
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

    return updated;
  },

  async publish(slug: string, _reviewedBy = 'Pleadings Legal Team'): Promise<CaseRecord | null> {
    const existing = await this.getBySlug(slug);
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

    return true;
  },

  async recordView(slug: string): Promise<number> {
    const normalized = slug.trim().toLowerCase();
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
  getAllCases: () => CaseStore.getAll(false),
  getPublishedCases: () => CaseStore.getAll(true),
  getCaseBySlug: (slug: string) => CaseStore.getBySlug(slug, false),
  saveCase: async (c: Partial<CaseRecord>) => {
    if (c.s) {
      const existing = await CaseStore.getBySlug(c.s);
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
};
