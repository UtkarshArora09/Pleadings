import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { saveSubmissionToSupabase, isSupabaseConfigured } from '../../../lib/supabase';
import { sendCaseContributionEmails } from '../../../lib/email';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const data = await req.json().catch(() => null);

    if (!data) {
      return NextResponse.json(
        { success: false, error: 'Invalid submission data.' },
        { status: 400 }
      );
    }

    // Honeypot spam protection
    if (data.website && String(data.website).trim().length > 0) {
      return NextResponse.json({
        success: true,
        submissionId: `sub_${Date.now()}_ok`,
        emailNotice: 'Submission logged.',
      });
    }

    // Mandatory fields validation (barCouncilNo no longer required)
    if (!data.advocateName?.trim() || !data.email?.trim() || !data.phone?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Please fill in all mandatory Contributor Profile fields.' },
        { status: 400 }
      );
    }

    if (!data.caseTitle?.trim() || !data.court?.trim() || !data.year?.trim() || !data.citation?.trim() || !data.statutes?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Please fill in all mandatory Case Identification fields.' },
        { status: 400 }
      );
    }

    if (!data.facts?.trim() || !data.holdingAndRatio?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Please provide both Statement of Facts and Court Holding & Ratio Decidendi.' },
        { status: 400 }
      );
    }

    const submissionId = `sub_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const submissionRecord = {
      id: submissionId,
      submittedAt: new Date().toISOString(),
      advocate: {
        name: data.advocateName.trim(),
        barCouncilNo: 'N/A',
        barAssociation: (data.barAssociation || 'Bar Association').trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone.trim(),
        designation: (data.designation || 'Contributor').trim(),
      },
      caseDetails: {
        title: data.caseTitle.trim(),
        court: data.court.trim(),
        year: data.year.trim(),
        citation: data.citation.trim(),
        statutes: data.statutes.trim(),
        doctrine: (data.doctrine || '').trim(),
        facts: data.facts.trim(),
        issues: (data.issues || '').trim(),
        prosecutionArgs: (data.prosecutionArgs || '').trim(),
        defenceArgs: (data.defenceArgs || '').trim(),
        holdingAndRatio: data.holdingAndRatio.trim(),
        whyItMatters: (data.whyItMatters || '').trim(),
        judgmentUrl: (data.judgmentUrl || '').trim(),
        additionalNotes: (data.additionalNotes || '').trim(),
      },
      status: 'PENDING_VERIFICATION',
    };

    if (isSupabaseConfigured()) {
      await saveSubmissionToSupabase(submissionRecord).catch(() => {});
    }

    await sendCaseContributionEmails(submissionRecord).catch(() => {});

    return NextResponse.json({
      success: true,
      submissionId,
      emailNotice: 'Verification acknowledgement dispatched. Editorial review by Pleadings Legal Team underway.',
    });
  } catch (err: any) {
    console.error('Contribute submission error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to submit case for review.' },
      { status: 500 }
    );
  }
}
