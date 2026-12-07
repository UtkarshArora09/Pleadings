import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { saveSubmissionToSupabase, isSupabaseConfigured } from '../../../lib/supabase';
import { sendCaseContributionEmails } from '../../../lib/email';
import { checkRateLimit, getVerifiedClientIp } from '../../../lib/rateLimit';
import { sanitizeHttpUrl } from '../../../lib/caseValidation';

export const dynamic = 'force-dynamic';

const ContributeSchema = z.object({
  advocateName: z.string().trim().min(1).max(160),
  barAssociation: z.string().trim().max(200).optional(),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(6).max(40),
  designation: z.string().trim().max(100).optional(),
  caseTitle: z.string().trim().min(2).max(300),
  court: z.string().trim().min(2).max(160),
  year: z.string().trim().min(2).max(20),
  citation: z.string().trim().min(1).max(300),
  statutes: z.string().trim().min(1).max(1000),
  doctrine: z.string().trim().max(500).optional(),
  facts: z.string().trim().min(5).max(15000),
  issues: z.string().trim().max(8000).optional(),
  prosecutionArgs: z.string().trim().max(8000).optional(),
  defenceArgs: z.string().trim().max(8000).optional(),
  holdingAndRatio: z.string().trim().min(5).max(15000),
  whyItMatters: z.string().trim().max(8000).optional(),
  judgmentUrl: z.string().trim().max(1000).optional(),
  additionalNotes: z.string().trim().max(5000).optional(),
  website: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const clientIp = getVerifiedClientIp(req);
  if (!checkRateLimit(`contribute:${clientIp}`, 5, 15 * 60 * 1000)) {
    return NextResponse.json(
      { success: false, error: 'Too many submissions from this connection. Please try again later.' },
      { status: 429 }
    );
  }

  try {
    const raw = await req.json().catch(() => null);

    if (!raw || typeof raw !== 'object') {
      return NextResponse.json(
        { success: false, error: 'Invalid submission data.' },
        { status: 400 }
      );
    }

    // Honeypot spam protection
    if (raw.website && String(raw.website).trim().length > 0) {
      return NextResponse.json({
        success: true,
        submissionId: `sub_${Date.now()}_ok`,
        emailNotice: 'Submission logged.',
      });
    }

    const parsed = ContributeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Please provide valid contributor and case fields within allowed limits.' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const safeJudgmentUrl = data.judgmentUrl ? sanitizeHttpUrl(data.judgmentUrl, '') : '';

    const submissionId = `sub_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const submissionRecord = {
      id: submissionId,
      submittedAt: new Date().toISOString(),
      advocate: {
        name: data.advocateName,
        barCouncilNo: 'N/A',
        barAssociation: data.barAssociation || 'Bar Association',
        email: data.email.toLowerCase(),
        phone: data.phone,
        designation: data.designation || 'Contributor',
      },
      caseDetails: {
        title: data.caseTitle,
        court: data.court,
        year: data.year,
        citation: data.citation,
        statutes: data.statutes,
        doctrine: data.doctrine || '',
        facts: data.facts,
        issues: data.issues || '',
        prosecutionArgs: data.prosecutionArgs || '',
        defenceArgs: data.defenceArgs || '',
        holdingAndRatio: data.holdingAndRatio,
        whyItMatters: data.whyItMatters || '',
        judgmentUrl: safeJudgmentUrl,
        additionalNotes: data.additionalNotes || '',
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
  } catch (err) {
    console.error('Contribute submission error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to submit case for review.' },
      { status: 500 }
    );
  }
}
