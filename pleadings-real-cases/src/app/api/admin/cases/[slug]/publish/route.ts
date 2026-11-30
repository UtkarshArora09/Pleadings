import { NextRequest, NextResponse } from 'next/server';
import { caseStore } from '../../../../../../lib/caseStore';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json().catch(() => ({}));
    const reviewedBy = body.reviewed_by || body.advocate_name;

    if (!reviewedBy) {
      return NextResponse.json(
        { success: false, error: 'Reviewing advocate name is required to publish.' },
        { status: 400 }
      );
    }

    const published = await caseStore.publishCase(slug, reviewedBy);
    if (!published) {
      return NextResponse.json({ success: false, error: 'Case not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: published });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to publish case' },
      { status: 500 }
    );
  }
}
