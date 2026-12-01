import nodemailer from 'nodemailer';

export interface AdvocateSubmission {
  id: string;
  submittedAt: string;
  advocate: {
    name: string;
    barCouncilNo: string;
    barAssociation: string;
    email: string;
    phone: string;
    designation: string;
  };
  caseDetails: {
    title: string;
    court: string;
    year: string;
    citation: string;
    statutes: string;
    doctrine?: string;
    facts: string;
    issues?: string;
    prosecutionArgs?: string;
    defenceArgs?: string;
    holdingAndRatio: string;
    whyItMatters?: string;
    judgmentUrl?: string;
    additionalNotes?: string;
  };
  status: string;
}

export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHttpUrl(rawUrl?: string | null, fallback = ''): string {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function sanitizeHeaderText(val: string, maxLen = 160): string {
  return String(val || '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Returns clean SMTP credentials from environment variables only.
 */
export function getSmtpCredentials() {
  const gmailUser = (
    process.env.GMAIL_USER ||
    process.env.SMTP_USER ||
    process.env.ADMIN_EMAIL ||
    ''
  ).trim();

  const rawPass =
    process.env.GMAIL_APP_PASSWORD ||
    process.env.GMAIL_PASSWORD ||
    process.env.SMTP_PASS ||
    '';
  const gmailPassword = rawPass.replace(/\s+/g, '').trim();

  return { gmailUser, gmailPassword };
}

/**
 * Returns admin notification recipients from environment variables.
 */
export function getAdminRecipients(): string[] {
  const csvRecipients = (process.env.ADMIN_NOTIFY_EMAILS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const candidates = [
    ...csvRecipients,
    process.env.ADMIN_EMAIL,
    process.env.GMAIL_USER,
    process.env.SMTP_USER,
  ];

  const unique = new Set<string>();
  for (const item of candidates) {
    if (item && item.trim() && item.includes('@')) {
      unique.add(item.trim().toLowerCase());
    }
  }
  return Array.from(unique);
}

/**
 * Creates a nodemailer transporter with strict TLS certificate verification enabled.
 */
export function createEmailTransporter() {
  const { gmailUser, gmailPassword } = getSmtpCredentials();
  if (!gmailUser || !gmailPassword) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 465,
    secure: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) === 465 : true,
    auth: {
      user: gmailUser,
      pass: gmailPassword,
    },
    tls: {
      rejectUnauthorized: true,
      minVersion: 'TLSv1.2',
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });
}

/**
 * Dispatches automated case contribution emails to Admin and Contributor.
 */
export async function sendCaseContributionEmails(
  submission: AdvocateSubmission
): Promise<{ success: boolean; adminDispatched: boolean; advocateDispatched: boolean; error?: string }> {
  const transporter = createEmailTransporter();
  const { gmailUser } = getSmtpCredentials();

  if (!transporter || !gmailUser) {
    return {
      success: false,
      adminDispatched: false,
      advocateDispatched: false,
      error: 'SMTP credentials not configured',
    };
  }

  const adminRecipients = getAdminRecipients();
  let adminDispatched = false;
  let advocateDispatched = false;
  let errorMsg: string | undefined;

  const refId = escapeHtml(submission.id.replace('sub_', '').slice(-7).toUpperCase());
  const safeJudgmentUrl = submission.caseDetails.judgmentUrl
    ? sanitizeHttpUrl(submission.caseDetails.judgmentUrl, '')
    : '';

  if (adminRecipients.length > 0) {
    try {
      const adminHtml = `
        <div style="font-family: Arial, Helvetica, sans-serif; background-color: #0E1016; color: #F3EFE6; padding: 24px; border-radius: 8px; max-width: 680px; margin: 0 auto; border: 1px solid #D4AF37;">
          <div style="border-bottom: 2px solid #D4AF37; padding-bottom: 12px; margin-bottom: 20px;">
            <h1 style="color: #E50914; margin: 0; font-size: 24px; letter-spacing: 2px; text-transform: uppercase;">PLEADINGS</h1>
            <p style="color: #D4AF37; margin: 4px 0 0 0; font-size: 12px; letter-spacing: 1.5px; text-transform: uppercase;">NEW CASE CONTRIBUTION SUBMISSION [REF: #${refId}]</p>
          </div>
          <div style="background-color: #171922; border: 1px solid #2a2d3d; border-radius: 6px; padding: 16px; font-size: 13px; line-height: 1.6;">
            <div><strong>Case Title:</strong> ${escapeHtml(submission.caseDetails.title)}</div>
            <div><strong>Court &amp; Year:</strong> ${escapeHtml(submission.caseDetails.court)} (${escapeHtml(submission.caseDetails.year)})</div>
            <div><strong>Citation:</strong> ${escapeHtml(submission.caseDetails.citation)}</div>
            <div><strong>Statutes:</strong> ${escapeHtml(submission.caseDetails.statutes)}</div>
            <div><strong>Contributor:</strong> ${escapeHtml(submission.advocate.name)} (${escapeHtml(submission.advocate.email)} · ${escapeHtml(submission.advocate.phone)})</div>
            ${safeJudgmentUrl ? `<div><strong>Judgment URL:</strong> <a href="${escapeHtml(safeJudgmentUrl)}" style="color:#D4AF37;">${escapeHtml(safeJudgmentUrl)}</a></div>` : ''}
            <hr style="border-color: #2a2d3d; margin: 12px 0;" />
            <div><strong>Facts:</strong><br/>${escapeHtml(submission.caseDetails.facts)}</div>
            <div style="margin-top: 10px;"><strong>Holding &amp; Ratio:</strong><br/>${escapeHtml(submission.caseDetails.holdingAndRatio)}</div>
          </div>
        </div>
      `;

      for (const recipient of adminRecipients) {
        await transporter.sendMail({
          from: `"Pleadings Editorial Desk" <${gmailUser}>`,
          to: recipient,
          subject: sanitizeHeaderText(`[Case Submission #${refId}] ${submission.caseDetails.title}`),
          html: adminHtml,
        });
      }
      adminDispatched = true;
    } catch (err: any) {
      errorMsg = err?.message || 'Admin email error';
    }
  }

  if (submission.advocate.email && submission.advocate.email.includes('@')) {
    try {
      const ackHtml = `
        <div style="font-family: Arial, Helvetica, sans-serif; color: #0d0d0d; padding: 24px; max-width: 600px; margin: 0 auto; border: 1px solid #e8e6e1;">
          <h2 style="margin-top: 0;">Submission Received — Pleadings Legal Team</h2>
          <p>Dear ${escapeHtml(submission.advocate.name)},</p>
          <p>Thank you for contributing <strong>${escapeHtml(submission.caseDetails.title)}</strong> (${escapeHtml(submission.caseDetails.citation)}).</p>
          <p>Reference ID: <strong>#${refId}</strong>. Our Pleadings Legal Team will review your submission against official court records and notify you once published.</p>
          <p style="color: #6a6a66; font-size: 12px; margin-top: 24px;">Pleadings — Real cases. Told like stories.</p>
        </div>
      `;

      await transporter.sendMail({
        from: `"Pleadings Legal Team" <${gmailUser}>`,
        to: submission.advocate.email,
        subject: sanitizeHeaderText(`[Pleadings #${refId}] Case Contribution Received: ${submission.caseDetails.title}`),
        html: ackHtml,
      });
      advocateDispatched = true;
    } catch {}
  }

  return {
    success: adminDispatched || advocateDispatched,
    adminDispatched,
    advocateDispatched,
    error: errorMsg,
  };
}

/**
 * Sends a clean notification email to configured admin recipients (used for editorial error reports).
 */
export async function sendAdminAlertEmail(opts: {
  subject: string;
  heading: string;
  fields: Array<{ label: string; value: string }>;
}): Promise<boolean> {
  const transporter = createEmailTransporter();
  const { gmailUser } = getSmtpCredentials();
  const adminRecipients = getAdminRecipients();

  if (!transporter || !gmailUser || adminRecipients.length === 0) {
    return false;
  }

  const timeStr = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  const rowsHtml = opts.fields
    .map(
      (f) =>
        `<div style="margin-bottom:8px;"><strong style="color:#D4AF37;">${escapeHtml(f.label)}:</strong> <span style="color:#F3EFE6;">${escapeHtml(f.value)}</span></div>`
    )
    .join('');

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; background-color: #0E1016; color: #F3EFE6; padding: 24px; border-radius: 8px; max-width: 650px; margin: 0 auto; border: 1px solid #D4AF37;">
      <div style="border-bottom: 2px solid #D4AF37; padding-bottom: 12px; margin-bottom: 18px;">
        <h1 style="color: #E50914; margin: 0; font-size: 20px; letter-spacing: 2px;">PLEADINGS</h1>
        <p style="color: #D4AF37; margin: 4px 0 0 0; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase;">${escapeHtml(opts.heading)}</p>
      </div>
      <div style="background-color: #171922; border: 1px solid #2a2d3d; border-radius: 6px; padding: 16px; font-size: 13px; line-height: 1.6;">
        ${rowsHtml}
      </div>
      <p style="margin: 14px 0 0 0; font-size: 11px; color: #94a3b8; text-align: center;">Received at ${escapeHtml(timeStr)} IST</p>
    </div>
  `;

  try {
    for (const recipient of adminRecipients) {
      await transporter.sendMail({
        from: `"Pleadings Notifications" <${gmailUser}>`,
        to: recipient,
        subject: sanitizeHeaderText(opts.subject),
        html,
      });
    }
    return true;
  } catch (err) {
    console.error('Failed to dispatch admin alert email:', err);
    return false;
  }
}
