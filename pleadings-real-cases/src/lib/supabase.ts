import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { CaseRecord } from './types.ts';

function getCredentials() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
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

export const PUBLIC_IMAGES_BUCKET = process.env.SUPABASE_IMAGES_BUCKET || 'case-images';

export async function uploadImageToSupabase(
  buffer: Buffer,
  fileName: string,
  contentType = 'image/jpeg'
): Promise<string | null> {
  const client = getSupabaseAdminClient();
  if (!client) return null;

  try {
    const filePath = `cases/${fileName}`;
    const { error } = await client.storage
      .from(PUBLIC_IMAGES_BUCKET)
      .upload(filePath, buffer, {
        contentType,
        upsert: true,
      });

    if (error) {
      console.warn('Supabase storage upload error:', error.message);
      return null;
    }

    const { data: publicUrlData } = client.storage.from(PUBLIC_IMAGES_BUCKET).getPublicUrl(filePath);
    return publicUrlData?.publicUrl || null;
  } catch (err) {
    console.warn('Supabase upload exception:', err);
    return null;
  }
}

export function hydrateCase(row: any): CaseRecord {
  const parsedData = typeof row.data === 'string' ? JSON.parse(row.data) : (row.data || {});

  // Extract Title
  const title =
    parsedData.t ||
    parsedData.title?.en ||
    parsedData.title ||
    row.title?.en ||
    row.title ||
    'Untitled Case';

  // Extract Category
  const category = parsedData.c || parsedData.category || parsedData.genre || 'Constitutional Law';

  // Extract Year
  const year = Number(parsedData.y || parsedData.year) || new Date().getFullYear();

  // Extract Date
  const date =
    parsedData.d ||
    parsedData.decisionDate ||
    parsedData.judgmentDate ||
    parsedData.date ||
    String(year);

  // Extract Citation
  const citation =
    parsedData.n ||
    parsedData.citation ||
    parsedData.citations?.primary ||
    parsedData.citationNumber ||
    '';

  // Extract Bench
  const bench =
    parsedData.b ||
    parsedData.bench ||
    (Array.isArray(parsedData.judges) ? parsedData.judges.join(', ') : '') ||
    'Supreme Court of India';

  // Extract Outcome / Verdict
  const outcome =
    parsedData.o ||
    parsedData.outcome ||
    parsedData.verdict ||
    parsedData.ratio ||
    'Judgment Delivered';

  // Extract Law
  const law = parsedData.l || parsedData.statutes || parsedData.provisions || '';

  // Extract Summary
  const summary =
    parsedData.sum ||
    parsedData.summary60s ||
    parsedData.summary ||
    parsedData.catalogBlurb ||
    '';

  // Extract 3 Narrative Acts
  const whatHappened =
    parsedData.w ||
    parsedData.whatHappened ||
    (Array.isArray(parsedData.episodes) ? parsedData.episodes[0]?.content || parsedData.episodes[0]?.body : '') ||
    parsedData.story ||
    '';

  const decision =
    parsedData.r ||
    parsedData.decision ||
    (Array.isArray(parsedData.episodes) ? parsedData.episodes[6]?.content || parsedData.episodes[6]?.body : '') ||
    parsedData.holding ||
    '';

  const impact =
    parsedData.i ||
    parsedData.impact ||
    (Array.isArray(parsedData.episodes) ? parsedData.episodes[7]?.content || parsedData.episodes[7]?.body : '') ||
    parsedData.precedentialEffect ||
    '';

  // Extract Slug
  const slug = row.slug || parsedData.s || parsedData.slug;

  const rawStatus = String(
    row.publish_status ||
      (typeof row.status === 'string' ? row.status : '') ||
      parsedData.publishStatus ||
      (typeof parsedData.status === 'string' ? parsedData.status : '') ||
      'PUBLISHED'
  ).toUpperCase();
  const isArchived = rawStatus === 'ARCHIVED' || parsedData.deleted === true;
  const isPub = !isArchived && rawStatus === 'PUBLISHED';

  return {
    s: slug,
    t: title,
    c: category,
    y: year,
    d: date,
    n: citation,
    b: bench,
    o: outcome,
    l: law,
    p: parsedData.p || parsedData.rank || 99,
    k: parsedData.k || parsedData.keywords || '',
    sum: summary,
    w: whatHappened,
    r: decision,
    i: impact,
    what_this_means:
      parsedData.what_this_means && typeof parsedData.what_this_means === 'object'
        ? {
            facts: typeof parsedData.what_this_means.facts === 'string' ? parsedData.what_this_means.facts : '',
            question: typeof parsedData.what_this_means.question === 'string' ? parsedData.what_this_means.question : '',
            decision: typeof parsedData.what_this_means.decision === 'string' ? parsedData.what_this_means.decision : '',
            dailyLife: typeof parsedData.what_this_means.dailyLife === 'string' ? parsedData.what_this_means.dailyLife : '',
          }
        : undefined,
    src: parsedData.src || parsedData.sourceUrl || parsedData.judgmentUrl || '',
    img: parsedData.img || parsedData.coverUrl || parsedData.heroImage || row.banner_image || '',
    img2: parsedData.img2 || parsedData.secondaryImage || '',
    cap: parsedData.cap || parsedData.caption || '',
    x: parsedData.x || [],
    timeline: Array.isArray(parsedData.timeline) && parsedData.timeline.length > 0
      ? parsedData.timeline
      : Array.isArray(row.timeline) && row.timeline.length > 0
      ? row.timeline
      : undefined,
    catalog_blurb: parsedData.catalog_blurb || parsedData.catalogBlurb || summary,
    status: isArchived ? 'archived' : isPub ? 'published' : 'draft',
    latest_mode:
      parsedData.latest_mode === '24h' ||
      parsedData.latest_mode === 'pinned' ||
      parsedData.latest_mode === 'excluded'
        ? parsedData.latest_mode
        : undefined,
    latest_added_at: typeof parsedData.latest_added_at === 'string' ? parsedData.latest_added_at : undefined,
    latest_expires_at: typeof parsedData.latest_expires_at === 'string' ? parsedData.latest_expires_at : undefined,
    views: Number(row.views ?? parsedData.views ?? 0),
    reviewed_by: 'Pleadings Legal Team',
    evidence: parsedData.evidence || null,
    report: parsedData.report || null,
    created_at: row.created_at || parsedData.created_at,
    updated_at: row.updated_at || parsedData.updated_at,
    published_at: parsedData.published_at || row.created_at || parsedData.created_at,
  };
}

export async function fetchCasesFromSupabase(): Promise<CaseRecord[]> {
  const client = getSupabaseAdminClient() || getSupabaseAnonClient();
  if (!client) return [];

  let { data, error } = await client
    .from('cases')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    // Retry without order if created_at column does not exist on older schema
    const retry = await client.from('cases').select('*');
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    console.warn('Supabase fetchCases error:', error?.message);
    return [];
  }

  return (data as any[]).map(hydrateCase).filter((c) => Boolean(c.s));
}

export async function fetchCaseBySlugFromSupabase(slug: string): Promise<CaseRecord | null> {
  const client = getSupabaseAdminClient() || getSupabaseAnonClient();
  if (!client || !slug) return null;

  const trimmed = slug.trim();
  let { data, error } = await client
    .from('cases')
    .select('*')
    .eq('slug', trimmed)
    .maybeSingle();

  if (!data && !error) {
    const ilikeRes = await client
      .from('cases')
      .select('*')
      .ilike('slug', trimmed)
      .maybeSingle();
    data = ilikeRes.data;
    error = ilikeRes.error;
  }

  if (error || !data) return null;

  return hydrateCase(data);
}

export async function upsertCaseToSupabase(caseItem: CaseRecord): Promise<boolean> {
  const client = getSupabaseAdminClient();
  if (!client) return false;

  const isArchived = caseItem.status === 'archived';
  const isPub = !isArchived && caseItem.status === 'published';
  const dbStatus = isArchived ? 'ARCHIVED' : isPub ? 'PUBLISHED' : 'DRAFT';

  const cleanPayload: CaseRecord & { deleted?: boolean } = {
    ...caseItem,
    status: isArchived ? 'archived' : isPub ? 'published' : 'draft',
    reviewed_by: 'Pleadings Legal Team',
    updated_at: new Date().toISOString(),
  };
  if (isArchived) {
    cleanPayload.deleted = true;
  } else {
    delete cleanPayload.deleted;
  }

  const jsonData = {
    ...cleanPayload,
    publishStatus: dbStatus,
  };

  const fullRow = {
    slug: caseItem.s,
    title: { en: caseItem.t, hi: caseItem.t },
    court: caseItem.b || 'Supreme Court of India',
    year: Number(caseItem.y) || new Date().getFullYear(),
    citation: caseItem.n || '',
    status: dbStatus,
    publish_status: dbStatus,
    category_tag: caseItem.c || 'Constitutional Law',
    banner_image: caseItem.img || '',
    views: typeof caseItem.views === 'number' ? caseItem.views : 0,
    data: jsonData,
    updated_at: new Date().toISOString(),
  };

  const { error } = await client
    .from('cases')
    .upsert(fullRow, { onConflict: 'slug' });

  if (!error) return true;

  console.warn('Supabase fullRow upsert error, retrying core columns:', error.message);

  // Fallback to minimal base columns in case optional schema columns differ
  const coreRow = {
    slug: caseItem.s,
    title: { en: caseItem.t, hi: caseItem.t },
    court: caseItem.b || 'Supreme Court of India',
    year: Number(caseItem.y) || new Date().getFullYear(),
    citation: caseItem.n || '',
    status: dbStatus,
    data: jsonData,
    updated_at: new Date().toISOString(),
  };

  const { error: retryErr } = await client
    .from('cases')
    .upsert(coreRow, { onConflict: 'slug' });

  if (retryErr) {
    console.error('Supabase core upsert error:', retryErr.message);
    throw new Error(`Database save failed: ${retryErr.message}`);
  }

  return true;
}

export async function deleteCaseFromSupabase(slug: string): Promise<boolean> {
  const client = getSupabaseAdminClient();
  if (!client || !slug) return false;

  const trimmed = slug.trim();
  const { error } = await client
    .from('cases')
    .delete()
    .ilike('slug', trimmed);

  if (error) {
    console.error('Supabase delete case error:', error.message);
    throw new Error(`Database delete failed: ${error.message}`);
  }

  return true;
}

export async function incrementCaseViewsAtomicInSupabase(slug: string): Promise<number | null> {
  const client = getSupabaseAdminClient();
  if (!client || !slug) return null;

  try {
    const { data: rpcViews, error: rpcError } = await client.rpc('increment_case_views', {
      p_slug: slug,
    });
    if (!rpcError && typeof rpcViews === 'number') {
      return rpcViews;
    }
  } catch {
    // Fall through to authoritative direct update if RPC is missing
  }

  try {
    const { data: row, error } = await client
      .from('cases')
      .select('slug, views, data')
      .eq('slug', slug)
      .maybeSingle();

    if (error || !row) return null;

    const currentData = (row.data && typeof row.data === 'object' ? row.data : {}) as Record<string, unknown>;
    const currentViews = typeof row.views === 'number'
      ? row.views
      : (typeof currentData.views === 'number' ? currentData.views : 0);
    const nextViews = currentViews + 1;

    await client
      .from('cases')
      .update({
        views: nextViews,
        data: {
          ...currentData,
          views: nextViews,
          updated_at: new Date().toISOString(),
        },
        updated_at: new Date().toISOString(),
      })
      .eq('slug', slug);

    return nextViews;
  } catch {
    return null;
  }
}

export async function getCaseViewsFromSupabase(slug: string): Promise<number> {
  const client = getSupabaseAdminClient() || getSupabaseAnonClient();
  if (!client || !slug) return 0;
  try {
    const { data: row } = await client
      .from('cases')
      .select('views, data')
      .eq('slug', slug)
      .maybeSingle();
    if (!row) return 0;
    if (typeof row.views === 'number') return row.views;
    const currentData = (row.data && typeof row.data === 'object' ? row.data : {}) as Record<string, unknown>;
    return typeof currentData.views === 'number' ? currentData.views : 0;
  } catch {
    return 0;
  }
}

export async function saveSubmissionToSupabase(submission: {
  id: string;
  submittedAt: string;
  advocate: {
    name: string;
    barCouncilNo: string;
    barAssociation: string;
    email: string;
    phone: string;
    designation: string;
  };
  caseDetails: Record<string, unknown>;
  status: string;
}): Promise<boolean> {
  const client = getSupabaseAdminClient();
  if (!client) return false;

  try {
    const { error } = await client.from('advocate_submissions').insert({
      id: submission.id,
      advocate_name: submission.advocate.name,
      bar_council_no: submission.advocate.barCouncilNo || 'N/A',
      bar_association: submission.advocate.barAssociation,
      email: submission.advocate.email,
      phone: submission.advocate.phone,
      designation: submission.advocate.designation,
      case_title: String(submission.caseDetails.title || ''),
      court: String(submission.caseDetails.court || ''),
      year: String(submission.caseDetails.year || ''),
      citation: String(submission.caseDetails.citation || ''),
      payload: submission,
      status: submission.status,
      submitted_at: submission.submittedAt,
    });
    if (!error) return true;
  } catch (e) {
    console.warn('Could not insert into advocate_submissions table:', e);
  }
  return false;
}

export async function saveErrorReportToSupabase(record: {
  id: string;
  slug: string;
  episode?: string | number;
  description: string;
  reporterEmail?: string;
  reportedAt: string;
}): Promise<boolean> {
  const client = getSupabaseAdminClient();
  if (!client) return false;

  try {
    const { error } = await client.from('editorial_error_reports').insert({
      id: record.id,
      case_slug: record.slug,
      episode: record.episode ? String(record.episode) : null,
      description: record.description,
      reporter_email: record.reporterEmail || null,
      reported_at: record.reportedAt,
    });
    if (!error) return true;
  } catch (e) {
    console.warn('Could not insert into editorial_error_reports table:', e);
  }
  return false;
}
