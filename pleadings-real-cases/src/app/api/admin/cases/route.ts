import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { caseStore } from '../../../../lib/caseStore';
import { isRequestAuthenticated } from '../../../../lib/auth';
import { parseAdminCasePayload } from '../../../../lib/caseValidation';
import type { CaseRecord } from '../../../../lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!isRequestAuthenticated(request)) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized. Admin credentials required.' },
      { status: 401 }
    );
  }

  try {
    const cases = await caseStore.getAllCases();
    return NextResponse.json({ success: true, count: cases.length, data: cases });
  } catch (error) {
    console.error('Admin GET cases failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch cases.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isRequestAuthenticated(request)) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized. Admin credentials required.' },
      { status: 401 }
    );
  }

  try {
    const rawBody = await request.json().catch(() => null);
    const body = parseAdminCasePayload(rawBody);
    if (!body || !body.t || !body.c) {
      return NextResponse.json(
        { success: false, error: 'Valid Title and Category are required.' },
        { status: 400 }
      );
    }

    const slug = (body.s || body.t || 'case')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 60);

    const newRecord: CaseRecord = {
      ...(body as CaseRecord),
      s: slug || `case-${Date.now()}`,
      status: body.status || 'draft',
      reviewed_by: 'Pleadings Legal Team',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const saved = await caseStore.saveCase(newRecord);
    caseStore.invalidateCache();
    revalidateTag('cases', 'max');
    revalidatePath('/');
    revalidatePath('/explore');
    revalidatePath('/latest');
    revalidatePath('/admin');
    revalidatePath('/sitemap.xml');
    revalidatePath('/api/cases');
    if (saved?.s) {
      revalidateTag(`case:${saved.s.toLowerCase()}`, 'max');
      revalidatePath(`/case/${saved.s}`);
    }

    return NextResponse.json({ success: true, data: saved, case: saved });
  } catch (error) {
    console.error('Admin POST case failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to save case.' },
      { status: 500 }
    );
  }
}
