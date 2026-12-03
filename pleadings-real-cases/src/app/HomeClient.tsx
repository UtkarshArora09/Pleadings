'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../lib/types.ts';
import SearchModal from '../components/SearchModal.tsx';
import { useLanguage } from '../components/LanguageContext';
import { UI_COPY } from '../lib/hindiDictionary';

interface HomeClientProps {
  cases: CaseRecord[];
}

export default function HomeClient({ cases }: HomeClientProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];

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
          <div className="kick">{ui.heroKick}</div>
          <h1>{ui.heroTitle}</h1>
        </div>
        <div>
          <p>{ui.heroLead}</p>
          <button
            type="button"
            className="sbox"
            onClick={() => setSearchOpen(true)}
            aria-label="Search cases"
          >
            <svg viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
            {ui.heroSearch}
          </button>
          <div style={{ marginTop: '14px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <Link className="btn" href="/explore">
              {ui.exploreCases}
            </Link>
            <Link className="btn ghost" href="/about">
              {ui.howWeWork}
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
