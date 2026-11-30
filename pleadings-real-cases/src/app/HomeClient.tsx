'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../lib/types';
import SearchModal from '../components/SearchModal';

interface HomeClientProps {
  cases: CaseRecord[];
}

export default function HomeClient({ cases }: HomeClientProps) {
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    function handleOpenSearch() {
      setSearchOpen(true);
    }
    window.addEventListener('pleadings_open_search', handleOpenSearch);
    return () => window.removeEventListener('pleadings_open_search', handleOpenSearch);
  }, []);

  return (
    <>
      <div className="hero">
        <div>
          <div className="kick">The Indian legal case library</div>
          <h1>The case. Clearly told.</h1>
        </div>
        <div>
          <p>Real court cases. Simple explanations. A better understanding of Indian law.</p>
          <button
            type="button"
            className="sbox w-full text-left cursor-pointer"
            onClick={() => setSearchOpen(true)}
            aria-label="Search cases"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" strokeWidth="2" className="text-[var(--mute)]">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
            <span>Search cases, courts, topics or judgments…</span>
          </button>
          <div style={{ marginTop: '14px' }}>
            <Link href="/explore" className="btn ghost inline-block">
              Explore all cases →
            </Link>
          </div>
        </div>
      </div>

      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        cases={cases}
      />
    </>
  );
}
