'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import KickerRosette from '../../components/KickerRosette';

export default function ContributePage() {
  const [formData, setFormData] = useState({
    advocateName: '',
    barAssociation: '',
    email: '',
    phone: '',
    designation: 'Advocate',
    caseTitle: '',
    court: 'Supreme Court of India',
    year: new Date().getFullYear().toString(),
    citation: '',
    statutes: '',
    doctrine: '',
    facts: '',
    issues: '',
    prosecutionArgs: '',
    defenceArgs: '',
    holdingAndRatio: '',
    whyItMatters: '',
    judgmentUrl: '',
    additionalNotes: '',
    website: '', // honeypot
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState<{ submissionId: string; emailNotice?: string } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/contribute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to submit case. Please check all required fields.');
      }

      setSubmissionSuccess(data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setErrorMessage(err?.message || 'An error occurred during submission. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmissionSuccess(null);
    setFormData({
      advocateName: '',
      barAssociation: '',
      email: '',
      phone: '',
      designation: 'Advocate',
      caseTitle: '',
      court: 'Supreme Court of India',
      year: new Date().getFullYear().toString(),
      citation: '',
      statutes: '',
      doctrine: '',
      facts: '',
      issues: '',
      prosecutionArgs: '',
      defenceArgs: '',
      holdingAndRatio: '',
      whyItMatters: '',
      judgmentUrl: '',
      additionalNotes: '',
      website: '',
    });
  };

  return (
    <div className="wrap pg" style={{ maxWidth: '820px', margin: '0 auto', paddingBottom: '80px' }}>
      {/* Top Banner */}
      <div style={{ textAlign: 'center', margin: '18px 0 36px' }}>
        <div className="kick" style={{ marginBottom: '12px' }}>
          <KickerRosette />
          <span>ADVOCATE CONTRIBUTOR NETWORK · VERIFIED SUBMISSIONS</span>
          <KickerRosette />
        </div>

        <h1 style={{ fontSize: 'clamp(32px, 6vw, 48px)', margin: '0 0 14px 0', lineHeight: 1.15 }}>
          Contribute A Landmark Case
        </h1>

        <p style={{ fontSize: '15px', color: 'var(--mute)', maxWidth: '640px', margin: '0 auto', lineHeight: 1.6 }}>
          Are you an advocate, legal researcher, or law practitioner? Submit case briefs, pivotal arguments, and ratio decidendi. After thorough verification against registry records, your submission will be published with full advocate contributor attribution.
        </p>
      </div>

      {/* Success State Receipt Card */}
      {submissionSuccess ? (
        <div style={{ backgroundColor: 'var(--card)', border: '1.5px solid var(--gold)', borderRadius: '8px', padding: '40px 32px', textAlign: 'center', boxShadow: '0 12px 30px rgba(0,0,0,0.06)' }}>
          <div style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: '28px', color: '#059669' }}>
            ✓
          </div>

          <span style={{ fontSize: '11px', fontFamily: 'ui-monospace, monospace', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--acc)', fontWeight: 800 }}>
            SUBMISSION RECEIVED &amp; LOGGED
          </span>

          <h2 style={{ fontSize: '26px', margin: '8px 0 10px', color: 'var(--ink)' }}>
            Case Under Editorial Review
          </h2>

          <p style={{ fontSize: '14px', color: 'var(--mute)', maxWidth: '520px', margin: '0 auto 24px', lineHeight: 1.6 }}>
            Thank you for your valuable contribution. Our editorial team is cross-referencing citations against official archives. After verification, your case brief will be published to the catalog.
          </p>

          <div style={{ backgroundColor: 'var(--soft)', border: '1px solid var(--line)', borderRadius: '6px', padding: '16px 20px', maxWidth: '420px', margin: '0 auto 28px', textAlign: 'left', fontFamily: 'ui-monospace, monospace', fontSize: '12px', lineHeight: 1.8 }}>
            <div>
              <span style={{ color: 'var(--mute)' }}>Reference ID:</span>{' '}
              <strong style={{ color: 'var(--acc)' }}>{submissionSuccess.submissionId}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--mute)' }}>Status:</span>{' '}
              <strong style={{ color: '#059669' }}>Pending Registry Verification</strong>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '14px' }}>
            <Link href="/explore" className="btn">
              Browse Published Cases →
            </Link>
            <button type="button" onClick={handleReset} className="btn ghost">
              + Submit Another Case
            </button>
          </div>
        </div>
      ) : (
        /* Submission Form */
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Honeypot */}
          <div style={{ display: 'none' }} aria-hidden="true">
            <input
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={formData.website}
              onChange={handleChange}
            />
          </div>

          {errorMessage && (
            <div style={{ padding: '14px 18px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', color: '#b91c1c', fontSize: '13px' }}>
              ✕ {errorMessage}
            </div>
          )}

          {/* SECTION 1: Advocate Profile */}
          <div style={{ backgroundColor: 'var(--card)', border: '1px solid var(--line)', borderRadius: '10px', padding: '28px', boxShadow: '0 4px 14px rgba(19,34,56,0.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid var(--line)', paddingBottom: '14px', marginBottom: '22px' }}>
              <span style={{ backgroundColor: 'var(--ink)', color: 'var(--gold-soft)', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 800, padding: '2px 8px', borderRadius: '2px' }}>
                01
              </span>
              <h2 style={{ fontSize: '17px', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Advocate / Contributor Profile
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  Full Legal Name *
                </label>
                <input
                  type="text"
                  name="advocateName"
                  required
                  value={formData.advocateName}
                  onChange={handleChange}
                  placeholder="e.g. Rajesh Sharma"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  Bar Association / Court *
                </label>
                <input
                  type="text"
                  name="barAssociation"
                  required
                  value={formData.barAssociation}
                  onChange={handleChange}
                  placeholder="e.g. Supreme Court Bar Association / Delhi HC"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  Designation / Practice Area
                </label>
                <input
                  type="text"
                  name="designation"
                  value={formData.designation}
                  onChange={handleChange}
                  placeholder="e.g. Advocate / Senior Counsel / Legal Researcher"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  Email Address *
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="advocate@chamber.com"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px' }}
                />
                <span style={{ display: 'block', fontSize: '11px', color: 'var(--mute)', marginTop: '4px' }}>
                  We will send verification &amp; publication updates to this address.
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  WhatsApp / Phone Number *
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px', fontFamily: 'ui-monospace, monospace' }}
                />
                <span style={{ display: 'block', fontSize: '11px', color: 'var(--mute)', marginTop: '4px' }}>
                  Used strictly for editorial verification coordination.
                </span>
              </div>
            </div>
          </div>

          {/* SECTION 2: Case Identification */}
          <div style={{ backgroundColor: 'var(--card)', border: '1px solid var(--line)', borderRadius: '10px', padding: '28px', boxShadow: '0 4px 14px rgba(19,34,56,0.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid var(--line)', paddingBottom: '14px', marginBottom: '22px' }}>
              <span style={{ backgroundColor: 'var(--ink)', color: 'var(--gold-soft)', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 800, padding: '2px 8px', borderRadius: '2px' }}>
                02
              </span>
              <h2 style={{ fontSize: '17px', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Case Identification &amp; Statutory Details
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  Case Title / Party Names *
                </label>
                <input
                  type="text"
                  name="caseTitle"
                  required
                  value={formData.caseTitle}
                  onChange={handleChange}
                  placeholder="e.g. State of Maharashtra v. Mayer Hans George"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                    Deciding Court *
                  </label>
                  <input
                    type="text"
                    name="court"
                    required
                    value={formData.court}
                    onChange={handleChange}
                    placeholder="Supreme Court of India"
                    style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                    Year of Judgment *
                  </label>
                  <input
                    type="number"
                    name="year"
                    required
                    value={formData.year}
                    onChange={handleChange}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px', fontFamily: 'ui-monospace, monospace' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                    Formal Citation *
                  </label>
                  <input
                    type="text"
                    name="citation"
                    required
                    value={formData.citation}
                    onChange={handleChange}
                    placeholder="e.g. 1965 AIR 722, 1965 SCR (1) 123"
                    style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px', fontFamily: 'ui-monospace, monospace' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  Key Statutes &amp; Sections (IPC / BNS / CrPC) *
                </label>
                <input
                  type="text"
                  name="statutes"
                  required
                  value={formData.statutes}
                  onChange={handleChange}
                  placeholder="e.g. Section 8(1) FERA 1947, Section 300 IPC (BNS 101)"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  Core Legal Doctrine / Category
                </label>
                <input
                  type="text"
                  name="doctrine"
                  value={formData.doctrine}
                  onChange={handleChange}
                  placeholder="e.g. Mens Rea in Regulatory Offences, Grave & Sudden Provocation"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  Indian Kanoon or Official Judgment URL
                </label>
                <input
                  type="url"
                  name="judgmentUrl"
                  value={formData.judgmentUrl}
                  onChange={handleChange}
                  placeholder="https://indiankanoon.org/doc/123456/"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px' }}
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: Factual Story, Arguments & Ratio */}
          <div style={{ backgroundColor: 'var(--card)', border: '1px solid var(--line)', borderRadius: '10px', padding: '28px', boxShadow: '0 4px 14px rgba(19,34,56,0.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid var(--line)', paddingBottom: '14px', marginBottom: '22px' }}>
              <span style={{ backgroundColor: 'var(--ink)', color: 'var(--gold-soft)', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 800, padding: '2px 8px', borderRadius: '2px' }}>
                03
              </span>
              <h2 style={{ fontSize: '17px', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Factual Story, Arguments &amp; Ratio Decidendi
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  1. Statement of Facts &amp; Narrative Hook *
                </label>
                <textarea
                  rows={4}
                  name="facts"
                  required
                  value={formData.facts}
                  onChange={handleChange}
                  placeholder="Describe what occurred leading up to the dispute or trial. What was the incident, context, and journey through lower courts?"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px', lineHeight: 1.6 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  2. Legal Issues Presented Before The Bench
                </label>
                <textarea
                  rows={3}
                  name="issues"
                  value={formData.issues}
                  onChange={handleChange}
                  placeholder="e.g. 1. Whether mens rea is an essential ingredient of Section 23(1A) of FERA? 2. Whether an RBI notification takes effect before publication?"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px', lineHeight: 1.6 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                    3A. Prosecution / Petitioner Arguments
                  </label>
                  <textarea
                    rows={4}
                    name="prosecutionArgs"
                    value={formData.prosecutionArgs}
                    onChange={handleChange}
                    placeholder="What were the core statutory and factual contentions raised by the State or Petitioner?"
                    style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px', lineHeight: 1.6 }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                    3B. Defence / Respondent Arguments
                  </label>
                  <textarea
                    rows={4}
                    name="defenceArgs"
                    value={formData.defenceArgs}
                    onChange={handleChange}
                    placeholder="What were the counter-arguments, exceptions, and precedents relied upon by the Defence?"
                    style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px', lineHeight: 1.6 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  4. Court Holding &amp; Ratio Decidendi (Binding Principle) *
                </label>
                <textarea
                  rows={4}
                  name="holdingAndRatio"
                  required
                  value={formData.holdingAndRatio}
                  onChange={handleChange}
                  placeholder="Summarize the core legal reasoning and final holding of the Bench. Why did the court decide the way it did?"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px', lineHeight: 1.6 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  5. Practical Utility &amp; Why This Case Matters (For Advocates &amp; Students)
                </label>
                <textarea
                  rows={3}
                  name="whyItMatters"
                  value={formData.whyItMatters}
                  onChange={handleChange}
                  placeholder="How can practicing advocates use this precedent today? What is the practical takeaway in trial or appellate advocacy?"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px', lineHeight: 1.6 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '6px' }}>
                  6. Key Paragraphs or Archival Notes (Optional)
                </label>
                <input
                  type="text"
                  name="additionalNotes"
                  value={formData.additionalNotes}
                  onChange={handleChange}
                  placeholder="Cite specific paragraph numbers (e.g. Paragraph 14, 22) or archival references."
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '6px', backgroundColor: 'var(--bg)', color: 'var(--ink)', fontSize: '14px' }}
                />
              </div>
            </div>
          </div>

          {/* Submission Notice & Action */}
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
            <p style={{ fontSize: '13px', color: 'var(--mute)', margin: 0 }}>
              Submissions enter our verification queue and undergo registry cross-referencing before publication.
            </p>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn"
              style={{ padding: '0 36px', height: '50px', fontSize: '15px' }}
            >
              {isSubmitting ? 'Verifying & Submitting...' : 'Submit Case For Review →'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
