import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { caseStore } from '../../../../../../lib/caseStore.ts';
import { isRequestAuthenticated } from '../../../../../../lib/auth';

export async function POST(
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
    const body = await request.json().catch(() => ({}));
    const shouldPublish = typeof body.publish === 'boolean' ? body.publish : true;

    const updated = shouldPublish
      ? await caseStore.publishCase(slug, 'Pleadings Legal Team')
      : await caseStore.unpublishCase(slug);

    if (!updated) {
      return NextResponse.json({ success: false, error: 'Case not found' }, { status: 404 });
    }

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
    console.error('Admin publish case failed:', error);
    return NextResponse.json({ success: false, error: 'Failed to update publish status.' }, { status: 500 });
  }
}
