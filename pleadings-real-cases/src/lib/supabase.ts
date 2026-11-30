import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { CaseRecord } from './types';

function getCredentials() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    '';
  const supabaseServiceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_KEY ||
    supabaseAnonKey;

  return {
    supabaseUrl: supabaseUrl.trim(),
    supabaseAnonKey: supabaseAnonKey.trim(),
    supabaseServiceKey: supabaseServiceKey.trim(),
  };
}

let supabaseAdminClient: SupabaseClient | null = null;
let supabaseAnonClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  const { supabaseUrl, supabaseAnonKey, supabaseServiceKey } = getCredentials();
  return Boolean(supabaseUrl && supabaseUrl.startsWith('http') && (supabaseAnonKey || supabaseServiceKey));
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (supabaseAdminClient) return supabaseAdminClient;
  const { supabaseUrl, supabaseServiceKey } = getCredentials();
  if (!supabaseUrl || !supabaseServiceKey) return null;

  supabaseAdminClient = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  });
  return supabaseAdminClient;
}

export function getSupabaseAnonClient(): SupabaseClient | null {
  if (supabaseAnonClient) return supabaseAnonClient;
  const { supabaseUrl, supabaseAnonKey } = getCredentials();
  if (!supabaseUrl || !supabaseAnonKey) return null;

  supabaseAnonClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });
  return supabaseAnonClient;
}

export async function fetchCasesFromSupabase(): Promise<CaseRecord[]> {
  const client = getSupabaseAdminClient() || getSupabaseAnonClient();
  if (!client) return [];

  const { data, error } = await client
    .from('cases')
    .select('slug, status, publish_status, title, data, evidence, report, reviewed_by, created_at, updated_at')
    .order('created_at', { ascending: false });

  if (error || !data) {
    console.warn('Supabase fetchCases error:', error?.message);
    return [];
  }

  return data.map((row: any) => {
    const parsedData = typeof row.data === 'string' ? JSON.parse(row.data) : (row.data || {});
    return {
      s: row.slug || parsedData.s,
      ...parsedData,
      status: row.publish_status === 'PUBLISHED' || row.status === 'published' ? 'published' : 'draft',
      reviewed_by: row.reviewed_by || parsedData.reviewed_by,
      report: typeof row.report === 'string' ? JSON.parse(row.report) : (row.report || parsedData.report),
      evidence: typeof row.evidence === 'string' ? JSON.parse(row.evidence) : (row.evidence || parsedData.evidence),
      created_at: row.created_at || parsedData.created_at,
      updated_at: row.updated_at || parsedData.updated_at,
    };
  });
}

export async function fetchCaseBySlugFromSupabase(slug: string): Promise<CaseRecord | null> {
  const client = getSupabaseAdminClient() || getSupabaseAnonClient();
  if (!client) return null;

  const { data, error } = await client
    .from('cases')
    .select('*')
    .eq('slug', slug)
    .single();

  if (error || !data) return null;

  const parsedData = typeof data.data === 'string' ? JSON.parse(data.data) : (data.data || {});
  return {
    s: data.slug || parsedData.s,
    ...parsedData,
    status: data.publish_status === 'PUBLISHED' || data.status === 'published' ? 'published' : 'draft',
    reviewed_by: data.reviewed_by || parsedData.reviewed_by,
    report: typeof data.report === 'string' ? JSON.parse(data.report) : (data.report || parsedData.report),
    evidence: typeof data.evidence === 'string' ? JSON.parse(data.evidence) : (data.evidence || parsedData.evidence),
    created_at: data.created_at || parsedData.created_at,
    updated_at: data.updated_at || parsedData.updated_at,
  };
}

export async function upsertCaseToSupabase(caseItem: CaseRecord): Promise<boolean> {
  const client = getSupabaseAdminClient();
  if (!client) return false;

  const isPub = caseItem.status === 'published';
  const row = {
    slug: caseItem.s,
    title: { en: caseItem.t, hi: caseItem.t },
    status: isPub ? 'published' : 'draft',
    publish_status: isPub ? 'PUBLISHED' : 'DRAFT',
    data: caseItem,
    evidence: caseItem.evidence || null,
    report: caseItem.report || null,
    reviewed_by: caseItem.reviewed_by || null,
    updated_at: new Date().toISOString(),
  };

  const { error } = await client.from('cases').upsert(row, { onConflict: 'slug' });
  if (error) {
    console.error('Supabase upsert error:', error.message);
    return false;
  }
  return true;
}

export async function deleteCaseFromSupabase(slug: string): Promise<boolean> {
  const client = getSupabaseAdminClient();
  if (!client) return false;

  const { error } = await client.from('cases').delete().eq('slug', slug);
  return !error;
}
