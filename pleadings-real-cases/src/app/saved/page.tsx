'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../../lib/types';
import CaseCard from '../../components/CaseCard';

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

        const res = await fetch('/api/cases');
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
      <div className="kick">Personal Library</div>
      <h1>Saved Cases</h1>
      <p className="lead">
        Cases you have bookmarked for offline review, legal reference, and quick reading.
      </p>

      {loading ? (
        <div className="p-16 text-center text-[var(--mute)]">Loading saved library…</div>
      ) : savedCases.length === 0 ? (
        <div className="p-16 text-center bg-[var(--soft)] rounded-3xl border border-[var(--line)] my-8">
          <div className="w-16 h-16 mx-auto mb-4 text-[var(--mute)]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <h3 className="text-xl font-normal text-[var(--ink)] mb-2">No saved cases yet</h3>
          <p className="text-sm text-[var(--mute)] max-w-sm mx-auto mb-6">
            Whenever you are reading a case, tap the bookmark icon in the top header to save it here.
          </p>
          <Link href="/explore" className="btn">
            Browse landmark cases →
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="text-xs uppercase tracking-wider text-[var(--mute)] font-medium">
            {savedCases.length} {savedCases.length === 1 ? 'case saved' : 'cases saved'}
          </div>
          <div className="list g">
            {savedCases.map((c) => (
              <CaseCard key={c.s} caseRecord={c} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
