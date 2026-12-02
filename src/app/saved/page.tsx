'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../../lib/types.ts';
import CaseCard from '../../components/CaseCard.tsx';

export default function SavedPage() {
  const [savedCases, setSavedCases] = useState<CaseRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSaved() {
      try {
        const raw = localStorage.getItem('pl_saved') || '[]';
        const slugs: string[] = JSON.parse(raw);

        if (!Array.isArray(slugs) || slugs.length === 0) {
          setSavedCases([]);
          setLoading(false);
          return;
        }

        const res = await fetch('/api/cases', { cache: 'no-store' });
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          const matched = json.data.filter((c: CaseRecord) => slugs.includes(c.s));
          setSavedCases(matched);
        }
      } catch (e) {
        console.error('Failed to load saved cases', e);
      } finally {
        setLoading(false);
      }
    }

    loadSaved();
    window.addEventListener('pleadings_bookmark_updated', loadSaved);
    return () => window.removeEventListener('pleadings_bookmark_updated', loadSaved);
  }, []);

  return (
    <div className="wrap pg">
      <div className="kick">Your library</div>
      <h1>Saved cases</h1>
      <p className="lead">Cases you&apos;ve bookmarked for later reading.</p>

      {loading ? (
        <div className="empty">
          <p>Loading your saved cases…</p>
        </div>
      ) : savedCases.length > 0 ? (
        <div className="list">
          {savedCases.map((c) => (
            <CaseCard key={c.s} caseRecord={c} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>No saved cases</h3>
          <p>Tap the bookmark icon on any case to save it here.</p>
          <Link className="btn" href="/explore" style={{ marginTop: '16px' }}>
            Explore cases
          </Link>
        </div>
      )}
    </div>
  );
}
