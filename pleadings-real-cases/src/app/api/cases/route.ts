import { NextResponse } from 'next/server';
import { caseStore } from '../../../lib/caseStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cases = await caseStore.getPublishedCases();
    return NextResponse.json({ success: true, count: cases.length, data: cases });
  } catch (error: any) {
    console.error('Error fetching cases:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch cases' },
      { status: 500 }
    );
  }
}
