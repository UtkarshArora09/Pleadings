'use client';

import React, { useState, useEffect } from 'react';
import { showToast } from './Toast';

interface ReportErrorButtonProps {
  caseSlug: string;
  caseTitle?: string;
}

export function ReportErrorButton({ caseSlug, caseTitle }: ReportErrorButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim()) return;

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/report-error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: caseSlug,
          caseTitle: caseTitle || caseSlug,
          description: description.trim(),
          reporterEmail: reporterEmail.trim(),
          website,
        }),
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        setSubmitted(true);
        showToast('Correction report sent to Pleadings Legal Team');
        setTimeout(() => {
          setIsOpen(false);
          setSubmitted(false);
          setDescription('');
          setReporterEmail('');
        }, 1800);
      } else {
        setErrorMsg(data?.error || 'Failed to submit correction report.');
      }
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '7px',
          padding: '9px 15px',
          borderRadius: '6px',
          border: '1px solid var(--line)',
          background: 'var(--card)',
          color: 'var(--ink)',
          fontSize: '13.5px',
          fontWeight: 500,
          cursor: 'pointer',
        }}
      >
        <span style={{ color: 'var(--acc)', fontWeight: 700 }}>!</span>
        <span>Report incorrect info / error</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-error-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(19, 34, 56, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '460px',
              background: 'var(--card)',
              color: 'var(--ink)',
              border: '1px solid var(--line)',
              borderRadius: '10px',
              padding: '24px',
              boxShadow: '0 20px 50px rgba(15, 27, 45, 0.25)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '12px',
                borderBottom: '1px solid var(--line)',
                marginBottom: '16px',
              }}
            >
              <span
                id="report-error-title"
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--acc)',
                }}
              >
                Editorial Correction Report
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close report dialog"
                style={{ fontSize: '18px', color: 'var(--mute)', padding: '2px 6px' }}
              >
                ✕
              </button>
            </div>

            {submitted ? (
              <div style={{ padding: '24px 8px', textAlign: 'center' }}>
                <div style={{ fontSize: '28px', color: '#15803d', marginBottom: '8px' }}>✓</div>
                <h3 style={{ fontSize: '20px', marginBottom: '6px' }}>Report Sent</h3>
                <p style={{ margin: 0, fontSize: '14px', color: 'var(--mute)' }}>
                  Our Pleadings Legal Team has been notified via email and will verify this case against official court records.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'none' }} aria-hidden="true">
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <p style={{ margin: 0, fontSize: '14px', color: '#2E3847', lineHeight: 1.55 }}>
                  Found a factual mistake, wrong citation, or misstated holding in{' '}
                  <strong>{caseTitle || caseSlug}</strong>? Notify the Pleadings Legal Team directly.
                </p>

                <div>
                  <label
                    htmlFor="report-desc"
                    style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: 'var(--mute)', marginBottom: '6px' }}
                  >
                    What needs correction? *
                  </label>
                  <textarea
                    id="report-desc"
                    rows={4}
                    required
                    minLength={8}
                    maxLength={3000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the inaccurate detail, wrong section, or citation..."
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid var(--line)',
                      borderRadius: '6px',
                      background: 'var(--bg)',
                      color: 'var(--ink)',
                      font: 'inherit',
                      fontSize: '14px',
                      resize: 'vertical',
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="report-email"
                    style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: 'var(--mute)', marginBottom: '6px' }}
                  >
                    Your Email (optional, for follow-up)
                  </label>
                  <input
                    id="report-email"
                    type="email"
                    value={reporterEmail}
                    onChange={(e) => setReporterEmail(e.target.value)}
                    placeholder="name@example.com"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid var(--line)',
                      borderRadius: '6px',
                      background: 'var(--bg)',
                      color: 'var(--ink)',
                      font: 'inherit',
                      fontSize: '14px',
                    }}
                  />
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    style={{
                      fontSize: '13px',
                      color: 'var(--acc)',
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: '4px',
                      padding: '8px 10px',
                    }}
                  >
                    {errorMsg}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '6px' }}>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => setIsOpen(false)}
                    style={{ height: '40px', padding: '0 16px', fontSize: '14px' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn"
                    disabled={isSubmitting}
                    style={{ height: '40px', padding: '0 18px', fontSize: '14px' }}
                  >
                    {isSubmitting ? 'Sending…' : 'Send Report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
