'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../lib/types.ts';
import SearchModal from '../components/SearchModal.tsx';
import { useLanguage } from '../components/LanguageContext';
import { UI_COPY } from '../lib/hindiDictionary';
import KickerRosette from '../components/KickerRosette';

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
          <div className="kick">
            <KickerRosette />
            <span>{ui.heroKick}</span>
            <KickerRosette />
          </div>
          <h1>
            {lang === 'en' ? (
              <>
                Indian law,
                <br />
                made clear.
              </>
            ) : (
              ui.heroTitle
            )}
          </h1>
        </div>
        <div>
          <p>
            {lang === 'en' ? (
              <>
                We turn real court judgments into plain-language
                <br className="hero-lead-br" /> explanations, so you can understand what the law says,
                <br className="hero-lead-br" /> and why, in minutes.
              </>
            ) : (
              ui.heroLead
            )}
          </p>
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
          <div className="hero-chips">
            <Link className="hero-chip" href="/explore?cat=Constitutional%20Law">
              {lang === 'hi' ? 'संवैधानिक' : 'Constitutional'}
            </Link>
            <Link className="hero-chip" href="/explore?cat=Criminal%20Law">
              {lang === 'hi' ? 'आपराधिक कानून' : 'Criminal Law'}
            </Link>
            <Link className="hero-chip" href="/explore?q=Supreme%20Court">
              {lang === 'hi' ? 'सुप्रीम कोर्ट' : 'Supreme Court'}
            </Link>
            <Link className="hero-chip" href="/explore?q=IPC">
              BNS / IPC
            </Link>
          </div>
          <div className="hero-actions">
            <Link className="btn" href="/explore">
              {ui.exploreCases} <span aria-hidden="true">→</span>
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
