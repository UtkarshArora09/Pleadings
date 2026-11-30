import { NextRequest, NextResponse } from 'next/server';
import { caseStore } from '../../../../../../lib/caseStore.ts';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    if (!slug) {
      return NextResponse.json({ success: false, error: 'Slug is required' }, { status: 400 });
    }
    const body = await request.json().catch(() => ({}));
    const shouldPublish = typeof body.publish === 'boolean' ? body.publish : true;
    const reviewedBy = body.reviewed_by || 'Admin Studio';

    const updated = shouldPublish
      ? await caseStore.publishCase(slug, reviewedBy)
      : await caseStore.unpublishCase(slug);

    return NextResponse.json({ success: true, case: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
