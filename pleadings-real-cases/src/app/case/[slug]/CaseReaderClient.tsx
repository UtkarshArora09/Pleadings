'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { CaseRecord } from '../../../lib/types.ts';
import { showToast } from '../../../components/Toast.tsx';

interface CaseReaderClientProps {
  caseRecord: CaseRecord;
}

export default function CaseReaderClient({ caseRecord }: CaseReaderClientProps) {
  const router = useRouter();
  const [isBookmarked, setIsBookmarked] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('pl_saved') || '[]');
      if (Array.isArray(saved) && saved.includes(caseRecord.s)) {
        setIsBookmarked(true);
      }
    } catch {}

    // Record verified read view in background
    if (caseRecord.s) {
      fetch(`/api/cases/${encodeURIComponent(caseRecord.s)}/view`, {
        method: 'POST',
      }).catch(() => {});
    }
  }, [caseRecord.s]);

  function handleToggleBookmark() {
    try {
      const raw = localStorage.getItem('pl_saved') || '[]';
      let saved: string[] = JSON.parse(raw);
      if (!Array.isArray(saved)) saved = [];

      let nextState = false;
      if (saved.includes(caseRecord.s)) {
        saved = saved.filter((id) => id !== caseRecord.s);
        nextState = false;
        showToast('Removed from saved');
      } else {
        saved.push(caseRecord.s);
        nextState = true;
        showToast('Saved to your library');
      }

      localStorage.setItem('pl_saved', JSON.stringify(saved));
      setIsBookmarked(nextState);
      window.dispatchEvent(new CustomEvent('pleadings_bookmark_updated'));
    } catch {
      showToast('Could not update bookmarks');
    }
  }

  function handleShare() {
    if (typeof window === 'undefined') return;
    const url = window.location.href;
    if (navigator.share) {
      navigator
        .share({
          title: `${caseRecord.t} — Pleadings`,
          text: caseRecord.sum,
          url,
        })
        .catch(() => {});
    } else {
      navigator.clipboard
        .writeText(url)
        .then(() => {
          showToast('Link copied to clipboard');
        })
        .catch(() => {
          showToast('Link: ' + url);
        });
    }
  }

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const waUrl = `https://wa.me/?text=${encodeURIComponent(`${caseRecord.t} — ${currentUrl}`)}`;

  return (
    <div className="ch">
      <button
        type="button"
        className="back"
        onClick={() => {
          if (window.history.length > 1) {
            router.back();
          } else {
            router.push('/explore');
          }
        }}
      >
        ‹ Back
      </button>

      <div style={{ display: 'flex' }}>
        <button
          type="button"
          className={`ib ${isBookmarked ? 'on' : ''}`}
          onClick={handleToggleBookmark}
          aria-pressed={isBookmarked}
          aria-label="Bookmark"
        >
          <svg viewBox="0 0 24 24">
            <path d="M6 3h12v18l-6-4-6 4z" />
          </svg>
        </button>

        <a
          className="ib"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share on WhatsApp"
          href={waUrl}
        >
          <svg viewBox="0 0 24 24">
            <path d="M4 20l1.3-4.2A8 8 0 1 1 8.2 18.8z" />
            <path d="M9 9c.3 2.5 2.5 4.7 6 6" />
          </svg>
        </a>

        <button
          type="button"
          className="ib"
          onClick={handleShare}
          aria-label="Share"
        >
          <svg viewBox="0 0 24 24">
            <path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
