import { NextRequest, NextResponse } from 'next/server';
import { caseStore } from '../../../../../lib/caseStore';
import type { CaseRecord } from '../../../../../lib/types';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const caseRecord = await caseStore.getCaseBySlug(slug);

    if (!caseRecord) {
      return NextResponse.json({ success: false, error: 'Case not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: caseRecord });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch case' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const existing = await caseStore.getCaseBySlug(slug);

    if (!existing) {
      return NextResponse.json({ success: false, error: 'Case not found' }, { status: 404 });
    }

    const updated: CaseRecord = {
      ...existing,
      ...body,
      s: slug,
      updated_at: new Date().toISOString(),
    };

    const saved = await caseStore.saveCase(updated);
    return NextResponse.json({ success: true, data: saved });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update case' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ok = await caseStore.deleteCase(slug);

    if (!ok) {
      return NextResponse.json({ success: false, error: 'Case not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, deletedSlug: slug });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete case' },
      { status: 500 }
    );
  }
}
