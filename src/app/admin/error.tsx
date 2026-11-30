'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function AdminErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Admin studio boundary caught an error:', error);
  }, [error]);

  return (
    <div style={{ padding: '60px 24px', maxWidth: '640px', margin: '0 auto', textAlign: 'center', color: '#ffffff' }}>
      <div
        style={{
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          background: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 20px',
          color: '#f87171',
          fontSize: '24px',
        }}
      >
        ⚠
      </div>

      <h1 style={{ fontSize: '24px', fontWeight: 700, margin: '0 0 12px 0' }}>
        Admin Studio Interruption
      </h1>

      <p style={{ fontSize: '14px', color: '#a9a49a', lineHeight: 1.6, margin: '0 0 24px 0' }}>
        An unexpected error occurred while loading this section of the studio. Your judicial records in Supabase and drafts remain completely safe.
      </p>

      {error?.message && (
        <div
          style={{
            background: 'rgba(0, 0, 0, 0.4)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            padding: '12px 16px',
            borderRadius: '4px',
            fontSize: '12px',
            fontFamily: 'ui-monospace, monospace',
            color: '#fca5a5',
            marginBottom: '24px',
            textAlign: 'left',
            overflowX: 'auto',
          }}
        >
          {error.message}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            background: '#D4AF37',
            color: '#0A0C10',
            fontWeight: 700,
            padding: '10px 20px',
            borderRadius: '4px',
            border: 'none',
            fontSize: '12px',
            cursor: 'pointer',
          }}
        >
          Reload Studio
        </button>

        <Link
          href="/"
          style={{
            background: 'rgba(255, 255, 255, 0.08)',
            color: '#ffffff',
            padding: '10px 20px',
            borderRadius: '4px',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            fontSize: '12px',
            textDecoration: 'none',
          }}
        >
          Return to Site
        </Link>
      </div>
    </div>
  );
}
