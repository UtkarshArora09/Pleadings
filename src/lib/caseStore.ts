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
let lastSyncTime = 0;
const CACHE_TTL = 2000; // Short 2s TTL so cross-lambda updates appear immediately

export const CaseStore = {
  async getAll(publishedOnly = false): Promise<CaseRecord[]> {
    if (isSupabaseConfigured() && Date.now() - lastSyncTime > CACHE_TTL) {
      try {
        const dbCases = await fetchCasesFromSupabase();
        if (dbCases.length > 0) {
          // Merge with initial cases so pre-seeded cases are never lost
          const existingSlugs = new Set(dbCases.map((c) => c.s));
          const nonOverwrittenInitial = INITIAL_CASES.filter((c) => !existingSlugs.has(c.s));
          inMemoryStore = [...dbCases, ...nonOverwrittenInitial];
          lastSyncTime = Date.now();
        }
      } catch (err) {
        console.warn('CaseStore sync exception:', err);
      }
    }

    if (publishedOnly) {
      return inMemoryStore.filter((c) => c.status === 'published');
    }
    return inMemoryStore;
  },

  async getBySlug(slug: string, publishedOnly = false): Promise<CaseRecord | null> {
    const normalized = slug.trim().toLowerCase();

    // Always try authoritative Supabase lookup first across serverless instances
    if (isSupabaseConfigured()) {
      try {
        const remote = await fetchCaseBySlugFromSupabase(normalized);
        if (remote) {
          const idx = inMemoryStore.findIndex((c) => c.s.toLowerCase() === normalized);
          if (idx >= 0) {
            inMemoryStore[idx] = remote;
          } else {
            inMemoryStore.unshift(remote);
          }
          if (publishedOnly && remote.status !== 'published') return null;
          return remote;
        }
      } catch (err) {
        console.warn('CaseStore remote getBySlug warning:', err);
      }
    }

    // Fallback to pre-seeded/memory store
    const found = inMemoryStore.find((c) => c.s.toLowerCase() === normalized);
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
    };

    if (isSupabaseConfigured()) {
      await upsertCaseToSupabase(newCase);
    }

    inMemoryStore.unshift(newCase);
    lastSyncTime = 0;

    return newCase;
  },

  async update(slug: string, updates: Partial<CaseRecord>): Promise<CaseRecord | null> {
    const existing = await this.getBySlug(slug);
    if (!existing) return null;

    const updated: CaseRecord = {
      ...existing,
      ...updates,
      s: existing.s, // slug remains stable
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
    lastSyncTime = 0;

    return updated;
  },

  async publish(slug: string, _reviewedBy = 'Pleadings Legal Team'): Promise<CaseRecord | null> {
    return this.update(slug, {
      status: 'published',
      reviewed_by: 'Pleadings Legal Team',
    });
  },

  async unpublish(slug: string): Promise<CaseRecord | null> {
    return this.update(slug, {
      status: 'draft',
      reviewed_by: 'Pleadings Legal Team',
    });
  },

  async delete(slug: string): Promise<boolean> {
    await this.getAll(false);
    const beforeCount = inMemoryStore.length;
    inMemoryStore = inMemoryStore.filter((c) => c.s !== slug);
    lastSyncTime = 0;

    if (isSupabaseConfigured()) {
      const deleted = await deleteCaseFromSupabase(slug).catch(() => false);
      return deleted || inMemoryStore.length < beforeCount;
    }

    return inMemoryStore.length < beforeCount;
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
