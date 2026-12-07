import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { saveErrorReportToSupabase } from '../../../lib/supabase';
import { sendAdminAlertEmail } from '../../../lib/email';
import { checkRateLimit, getVerifiedClientIp } from '../../../lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const clientIp = getVerifiedClientIp(req);
  if (!checkRateLimit(`report_error:${clientIp}`, 5, 15 * 60 * 1000)) {
    return NextResponse.json(
      { success: false, error: 'Too many correction reports. Please wait a few minutes.' },
      { status: 429 }
    );
  }

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ success: false, error: 'Invalid request payload.' }, { status: 400 });
    }

    const slug = typeof body.slug === 'string' ? body.slug.trim() : '';
    const caseTitle = typeof body.caseTitle === 'string' ? body.caseTitle.trim() : slug;
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const reporterEmail = typeof body.reporterEmail === 'string' ? body.reporterEmail.trim() : '';
    const website = typeof body.website === 'string' ? body.website.trim() : '';

    // Honeypot check
    if (website.length > 0) {
      return NextResponse.json({
        success: true,
        message: 'Correction report submitted to Pleadings Legal Team successfully.',
      });
    }

    if (!slug || slug.length > 200) {
      return NextResponse.json({ success: false, error: 'Case reference is required.' }, { status: 400 });
    }

    if (description.length < 8 || description.length > 3000) {
      return NextResponse.json(
        { success: false, error: 'Please provide a brief description of the issue (at least 8 characters).' },
        { status: 400 }
      );
    }

    if (reporterEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail)) {
      return NextResponse.json({ success: false, error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const record = {
      id: `err_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      slug,
      description,
      reporterEmail: reporterEmail || undefined,
      reportedAt: new Date().toISOString(),
    };

    const persisted = await saveErrorReportToSupabase(record);

    const emailSent = await sendAdminAlertEmail({
      subject: `[Editorial Correction] ${caseTitle || slug}`,
      heading: 'NEW EDITORIAL CORRECTION REPORT',
      fields: [
        { label: 'Report ID', value: record.id },
        { label: 'Case Title', value: caseTitle || slug },
        { label: 'Case Slug', value: slug },
        { label: 'Description', value: description },
        { label: 'Reporter Email', value: reporterEmail || 'Anonymous' },
        { label: 'Stored in Database', value: persisted ? 'Yes' : 'Email alert only' },
      ],
    });

    return NextResponse.json({
      success: true,
      reportId: record.id,
      persisted,
      emailSent,
      message: 'Correction report submitted to Pleadings Legal Team successfully.',
    });
  } catch (err) {
    console.error('Report error route exception:', err);
    return NextResponse.json(
      { success: false, error: 'Internal server error while submitting report.' },
      { status: 500 }
    );
  }
}
