import { NextRequest, NextResponse } from 'next/server';
import { caseStore } from '../../../../lib/caseStore';
import type { CaseRecord } from '../../../../lib/types';

export async function GET() {
  try {
    const cases = await caseStore.getAllCases();
    return NextResponse.json({ success: true, count: cases.length, data: cases });
  } catch (error: any) {
    console.error('Admin GET cases failed:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch cases' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.t || !body.c) {
      return NextResponse.json(
        { success: false, error: 'Title and Category are required' },
        { status: 400 }
      );
    }

    const slug = body.s || body.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const newRecord: CaseRecord = {
      ...body,
      s: slug,
      status: body.status || 'draft',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const saved = await caseStore.saveCase(newRecord);
    return NextResponse.json({ success: true, data: saved });
  } catch (error: any) {
    console.error('Admin POST case failed:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to save case' },
      { status: 500 }
    );
  }
}
