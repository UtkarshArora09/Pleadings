import type { Metadata } from 'next';
import React from 'react';
import { redirect } from 'next/navigation';
import { caseStore } from '../../lib/caseStore';
import { isServerAuthenticated } from '../../lib/auth';
import AdminStudioClient from './AdminStudioClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0; // always fresh in admin

export const metadata: Metadata = {
  title: 'Admin Studio — Pleadings',
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const isAuth = await isServerAuthenticated();
  if (!isAuth) {
    redirect('/admin/login?returnUrl=/admin');
  }

  const cases = await caseStore.getAllCases();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontFamily: 'ui-monospace, monospace', color: '#D4AF37', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: '8px' }}>
          <span>🏛️</span>
          <span>Editorial Backoffice</span>
        </div>
        <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.04em', margin: '0 0 8px 0', fontFamily: 'ui-monospace, monospace' }}>
          Case Catalog &amp; Editor Studio
        </h1>
        <p style={{ fontSize: '14px', color: '#a9a49a', margin: 0, lineHeight: 1.6 }}>
          Manage published cases and drafts, upload Supreme Court judgment PDFs for verified zero-hallucination extraction, and edit timeline milestones.
        </p>
      </div>

      <AdminStudioClient initialCases={cases} />
    </div>
  );
}
