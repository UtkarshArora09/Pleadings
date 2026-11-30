'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { CaseRecord } from '../../../lib/types';
import { showToast } from '../../../components/Toast';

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
        showToast('Removed from saved cases');
      } else {
        saved.push(caseRecord.s);
        nextState = true;
        showToast('Saved to your reading list');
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
      navigator.share({
        title: `${caseRecord.t} — Pleadings`,
        text: caseRecord.sum,
        url,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url).then(() => {
        showToast('Case link copied to clipboard');
      }).catch(() => {
        showToast('Link: ' + url);
      });
    }
  }

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const waUrl = `https://wa.me/?text=${encodeURIComponent(`${caseRecord.t} — ${currentUrl}`)}`;

  return (
    <div className="ch flex items-center justify-between py-2 mb-4 border-b border-[var(--line)]">
      <button
        type="button"
        onClick={() => {
          if (window.history.length > 1) {
            router.back();
          } else {
            router.push('/explore');
          }
        }}
        className="back text-sm font-medium text-[var(--mute)] hover:text-[var(--ink)] flex items-center gap-1 cursor-pointer"
      >
        ‹ Back
      </button>

      <div className="flex items-center gap-2">
        {/* Bookmark */}
        <button
          type="button"
          onClick={handleToggleBookmark}
          aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark case'}
          className={`ib ${isBookmarked ? 'on text-[var(--acc)]' : 'text-[var(--mute)]'} hover:text-[var(--ink)] p-2 rounded-lg`}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill={isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
            <path d="M6 3h12v18l-6-4-6 4z" />
          </svg>
        </button>

        {/* WhatsApp Share */}
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share on WhatsApp"
          className="ib text-[var(--mute)] hover:text-[#25D366] p-2 rounded-lg"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm.01 1.67c2.2 0 4.26.86 5.82 2.42a8.19 8.19 0 0 1 2.41 5.82c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24z" />
          </svg>
        </a>

        {/* General Share */}
        <button
          type="button"
          onClick={handleShare}
          aria-label="Share case link"
          className="ib text-[var(--mute)] hover:text-[var(--ink)] p-2 rounded-lg"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
