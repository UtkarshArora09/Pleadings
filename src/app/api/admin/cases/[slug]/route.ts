import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { caseStore } from '../../../../../lib/caseStore.ts';
import { isRequestAuthenticated } from '../../../../../lib/auth';
import { parseAdminCasePayload } from '../../../../../lib/caseValidation';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!isRequestAuthenticated(request)) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized. Admin credentials required.' },
      { status: 401 }
    );
  }

  try {
    const { slug } = await params;
    if (!slug) {
      return NextResponse.json({ success: false, error: 'Slug is required' }, { status: 400 });
    }
    const c = await caseStore.getAdminCaseBySlug(slug);
    if (!c) {
      return NextResponse.json({ success: false, error: 'Case not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: c, case: c });
  } catch (error) {
    console.error('Admin GET case failed:', error);
    return NextResponse.json({ success: false, error: 'Failed to load case.' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!isRequestAuthenticated(request)) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized. Admin credentials required.' },
      { status: 401 }
    );
  }

  try {
    const { slug } = await params;
    const rawUpdates = await request.json().catch(() => null);
    const updates = parseAdminCasePayload(rawUpdates);
    if (!updates) {
      return NextResponse.json({ success: false, error: 'Invalid case payload.' }, { status: 400 });
    }

    const updated = await caseStore.saveCase({
      ...updates,
      s: slug,
      reviewed_by: 'Pleadings Legal Team',
    });

    caseStore.invalidateCache();
    revalidateTag('cases', 'max');
    revalidateTag(`case:${slug.toLowerCase()}`, 'max');
    revalidatePath('/');
    revalidatePath('/explore');
    revalidatePath('/latest');
    revalidatePath('/admin');
    revalidatePath('/sitemap.xml');
    revalidatePath('/api/cases');
    revalidatePath(`/case/${slug}`);

    return NextResponse.json({ success: true, data: updated, case: updated });
  } catch (error) {
    console.error('Admin PUT case failed:', error);
    return NextResponse.json({ success: false, error: 'Failed to update case.' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!isRequestAuthenticated(request)) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized. Admin credentials required.' },
      { status: 401 }
    );
  }

  try {
    const { slug } = await params;
    if (!slug) {
      return NextResponse.json({ success: false, error: 'Slug is required' }, { status: 400 });
    }
    const success = await caseStore.deleteCase(slug);
    caseStore.invalidateCache();
    revalidateTag('cases', 'max');
    revalidateTag(`case:${slug.toLowerCase()}`, 'max');
    revalidatePath('/');
    revalidatePath('/explore');
    revalidatePath('/latest');
    revalidatePath('/admin');
    revalidatePath('/sitemap.xml');
    revalidatePath('/api/cases');
    revalidatePath(`/case/${slug}`);
    return NextResponse.json({ success });
  } catch (error) {
    console.error('Admin DELETE case failed:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete case.' }, { status: 500 });
  }
}
