import { NextRequest, NextResponse } from 'next/server';
import { caseStore } from '../../../lib/caseStore';

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=15, s-maxage=60, stale-while-revalidate=300',
  'CDN-Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
  'Netlify-CDN-Cache-Control': 'public, durable, max-age=60, stale-while-revalidate=300',
};

export async function GET(request: NextRequest) {
  try {
    const mode = request.nextUrl.searchParams.get('mode');
    const cases =
      mode === 'summary'
        ? await caseStore.getPublishedSummaries()
        : await caseStore.getPublishedCases();

    return NextResponse.json(
      { success: true, count: cases.length, data: cases },
      { headers: CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('Error fetching cases:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch cases' },
      { status: 500 }
    );
  }
}
