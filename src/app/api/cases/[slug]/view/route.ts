import { NextRequest, NextResponse } from 'next/server';
import { caseStore } from '../../../../../lib/caseStore.ts';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_STORE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

// Simple in-memory deduplication cache: IP:slug -> timestamp
const viewDebounceMap = new Map<string, number>();
const DEBOUNCE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return '127.0.0.1';
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    if (!slug || slug.length > 200) {
      return NextResponse.json({ success: false, error: 'Slug is required' }, { status: 400 });
    }

    const clientIp = getClientIp(request);
    const debounceKey = `${clientIp}:${slug.toLowerCase()}`;
    const now = Date.now();
    const lastViewTime = viewDebounceMap.get(debounceKey) || 0;

    if (now - lastViewTime < DEBOUNCE_WINDOW_MS) {
      // Deduplicate rapid repeat views from same IP within 10 minutes
      const currentViews = await caseStore.getViews(slug);
      return NextResponse.json(
        { success: true, slug, views: currentViews, deduplicated: true },
        { headers: NO_STORE }
      );
    }

    viewDebounceMap.set(debounceKey, now);

    // Garbage collect debounce map if it gets too large
    if (viewDebounceMap.size > 10000) {
      for (const [key, timestamp] of viewDebounceMap.entries()) {
        if (now - timestamp > DEBOUNCE_WINDOW_MS) {
          viewDebounceMap.delete(key);
        }
      }
    }

    const views = await caseStore.recordView(slug);
    return NextResponse.json({ success: true, slug, views }, { headers: NO_STORE });
  } catch (error) {
    console.error('Error recording case view:', error);
    return NextResponse.json({ success: false, error: 'Failed to record view' }, { status: 500 });
  }
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    if (!slug || slug.length > 200) {
      return NextResponse.json({ success: false, error: 'Slug is required' }, { status: 400 });
    }
    const views = await caseStore.getViews(slug);
    return NextResponse.json({ success: true, slug, views }, { headers: NO_STORE });
  } catch (error) {
    console.error('Error fetching case views:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch views' }, { status: 500 });
  }
}
