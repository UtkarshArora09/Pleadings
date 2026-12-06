'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { CaseRecord } from '../../../lib/types.ts';
import { estimateReadTime } from '../../../lib/readTime.ts';
import { buildCaseShareCopy } from '../../../lib/shareCard.ts';
import { buildWhatThisMeans } from '../../../lib/whatThisMeans.ts';
import { useLanguage } from '../../../components/LanguageContext';
import { UI_COPY } from '../../../lib/hindiDictionary';
import LanguageToggle from '../../../components/LanguageToggle';
import { showToast } from '../../../components/Toast.tsx';

interface CaseReaderClientProps {
  caseRecord: CaseRecord;
}

export default function CaseReaderClient({ caseRecord }: CaseReaderClientProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [shareUrl, setShareUrl] = useState(`/case/${encodeURIComponent(caseRecord.s)}`);

  useEffect(() => {
    setShareUrl(window.location.href);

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

  const readTime = estimateReadTime(caseRecord);
  const breakdown = buildWhatThisMeans(caseRecord);
  const shareCopy = buildCaseShareCopy(caseRecord, readTime, breakdown.dailyLife);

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
      try {
        const snapRaw = localStorage.getItem('pl_saved_snapshots') || '{}';
        const snaps = JSON.parse(snapRaw) as Record<string, CaseRecord>;
        const nextSnaps: Record<string, CaseRecord> = snaps && typeof snaps === 'object' ? { ...snaps } : {};
        if (nextState) {
          nextSnaps[caseRecord.s] = {
            ...caseRecord,
            read_time: readTime,
            w: '',
            r: '',
            i: '',
            x: [],
            img2: '',
            cap: '',
            timeline: undefined,
            what_this_means: undefined,
            evidence: null,
            report: null,
          };
        } else {
          delete nextSnaps[caseRecord.s];
        }
        localStorage.setItem('pl_saved_snapshots', JSON.stringify(nextSnaps));
      } catch {}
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
          title: shareCopy.ogTitle,
          text: shareCopy.text,
          url,
        })
        .catch(() => {});
    } else {
      navigator.clipboard
        .writeText(shareCopy.formatWithUrl(url))
        .then(() => {
          showToast('Brief & link copied — ready to share');
        })
        .catch(() => {
          showToast('Link: ' + url);
        });
    }
  }

  const waUrl = `https://wa.me/?text=${encodeURIComponent(shareCopy.formatWithUrl(shareUrl))}`;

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
        {ui.back}
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <LanguageToggle compact />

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
          title="Share on WhatsApp"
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
          title="Share brief & link"
        >
          <svg viewBox="0 0 24 24">
            <path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
