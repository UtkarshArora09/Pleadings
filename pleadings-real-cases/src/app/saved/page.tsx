'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../../lib/types.ts';
import CaseCard from '../../components/CaseCard.tsx';
import KickerRosette from '../../components/KickerRosette.tsx';

export default function SavedPage() {
  const [savedCases, setSavedCases] = useState<CaseRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadSaved() {
      try {
        const raw = localStorage.getItem('pl_saved') || '[]';
        const slugs: string[] = JSON.parse(raw);

        if (!Array.isArray(slugs) || slugs.length === 0) {
          if (active) {
            setSavedCases([]);
            setLoading(false);
          }
          return;
        }

        // Instant hydration from local bookmark snapshots or session summary cache
        const slugSet = new Set(slugs);
        let hydratedCount = 0;
        try {
          const snapRaw = localStorage.getItem('pl_saved_snapshots');
          const cachedRaw = sessionStorage.getItem('pl_cases_summary_cache');
          const snapMap = snapRaw ? (JSON.parse(snapRaw) as Record<string, CaseRecord>) : {};
          const cachedList = cachedRaw ? (JSON.parse(cachedRaw) as CaseRecord[]) : [];
          const cachedMap = new Map<string, CaseRecord>(
            Array.isArray(cachedList) ? cachedList.map((item) => [item.s, item]) : []
          );

          const instant: CaseRecord[] = [];
          for (const slug of slugs) {
            const hit = (snapMap && snapMap[slug]) || cachedMap.get(slug);
            if (hit) instant.push(hit);
          }
          hydratedCount = instant.length;
          if (active && hydratedCount > 0) {
            setSavedCases(instant);
            setLoading(false);
          }
        } catch {}

        const res = await fetch('/api/cases?mode=summary');
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          const matched = (json.data as CaseRecord[]).filter((c) => slugSet.has(c.s));
          if (active) {
            setSavedCases(matched);
          }
          try {
            sessionStorage.setItem('pl_cases_summary_cache', JSON.stringify(json.data));
            const snapNext: Record<string, CaseRecord> = {};
            for (const item of matched) {
              snapNext[item.s] = item;
            }
            localStorage.setItem('pl_saved_snapshots', JSON.stringify(snapNext));
          } catch {}
        }
      } catch (e) {
        console.error('Failed to load saved cases', e);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSaved();
    window.addEventListener('pleadings_bookmark_updated', loadSaved);
    return () => {
      active = false;
      window.removeEventListener('pleadings_bookmark_updated', loadSaved);
    };
  }, []);

  return (
    <div className="wrap pg">
      <div className="kick">
        <KickerRosette />
        <span>Your library</span>
        <KickerRosette />
      </div>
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
