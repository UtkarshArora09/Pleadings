import React from 'react';
import { caseStore } from '../../lib/caseStore';
import AdminStudioClient from './AdminStudioClient';

export const revalidate = 0; // always fresh in admin

export default async function AdminPage() {
  const cases = await caseStore.getAllCases();

  return (
    <div className="wrap pg adm">
      <div className="kick" style={{ marginTop: '20px' }}>
        Editorial Backoffice
      </div>
      <h1>Editor Studio & Ingestion Pipeline</h1>
      <p className="lead">
        Upload Supreme Court judgment PDFs to auto-extract verified narratives with zero AI hallucination, or edit and publish case records to the live catalog.
      </p>

      <AdminStudioClient initialCases={cases} />
    </div>
  );
}
