'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../lib/types.ts';
import SearchModal from '../components/SearchModal.tsx';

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
          <h1>Indian law, made clear.</h1>
        </div>
        <div>
          <p>We turn real court judgments into plain-language explanations, so you can understand what the law says, and why, in minutes.</p>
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
            Search cases, courts, topics or judgments…
          </button>
          <div style={{ marginTop: '14px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <Link className="btn" href="/explore">
              Explore cases
            </Link>
            <Link className="btn ghost" href="/about">
              How we work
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
