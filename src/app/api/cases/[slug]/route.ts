import { NextRequest, NextResponse } from 'next/server';
import { caseStore } from '../../../../lib/caseStore';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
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

    return NextResponse.json({ success: true, data: caseRecord });
  } catch (error: any) {
    console.error('Error fetching case by slug:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch case' },
      { status: 500 }
    );
  }
}
