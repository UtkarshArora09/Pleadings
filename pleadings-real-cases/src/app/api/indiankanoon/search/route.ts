import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getVerifiedClientIp } from '../../../../lib/rateLimit';
import { isIndianKanoonConfigured, searchIndianKanoon } from '../../../../lib/indianKanoon';

export async function GET(request: NextRequest) {
  const clientIp = getVerifiedClientIp(request);
  if (!checkRateLimit(`ik_search:${clientIp}`, 12, 60 * 1000)) {
    return NextResponse.json(
      { success: false, error: 'Too many archive search requests. Please wait a minute.' },
      { status: 429 }
    );
  }

  const rawQuery = request.nextUrl.searchParams.get('q') || '';
  const query = rawQuery.trim().replace(/\s+/g, ' ');
  if (query.length < 3 || query.length > 140) {
    return NextResponse.json(
      { success: false, error: 'Please enter at least 3 characters to search Indian Kanoon.' },
      { status: 400 }
    );
  }

  if (!isIndianKanoonConfigured()) {
    return NextResponse.json(
      { success: false, error: 'Indian Kanoon API integration is not configured.' },
      { status: 503 }
    );
  }

  try {
    const results = await searchIndianKanoon(query);
    return NextResponse.json(
      {
        success: true,
        attribution: 'indiankanoon',
        query,
        count: results.length,
        results,
      },
      {
        headers: {
          'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    );
  } catch (error) {
    console.error('Indian Kanoon search route error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to search Indian Kanoon archives.' },
      { status: 500 }
    );
  }
}
