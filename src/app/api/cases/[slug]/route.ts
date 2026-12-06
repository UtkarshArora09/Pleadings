import { NextRequest, NextResponse } from 'next/server';
import { caseStore } from '../../../../lib/caseStore';

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=15, s-maxage=60, stale-while-revalidate=300',
  'CDN-Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
  'Netlify-CDN-Cache-Control': 'public, durable, max-age=60, stale-while-revalidate=300',
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const caseRecord = await caseStore.getCaseBySlug(slug);

    if (!caseRecord || caseRecord.status === 'draft') {
      return NextResponse.json(
        { success: false, error: 'Case not found or not published' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, data: caseRecord },
      { headers: CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('Error fetching case by slug:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch case' },
      { status: 500 }
    );
  }
}
