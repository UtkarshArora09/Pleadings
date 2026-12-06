import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { caseStore } from '../../../../../lib/caseStore.ts';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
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
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const updates = await request.json();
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
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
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
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
