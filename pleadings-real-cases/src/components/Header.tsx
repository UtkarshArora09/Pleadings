'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LanguageToggle from './LanguageToggle';
import { useLanguage } from './LanguageContext';
import { UI_COPY } from '../lib/hindiDictionary';

interface HeaderProps {
  onOpenSearch?: () => void;
}

export default function Header({ onOpenSearch }: HeaderProps) {
  const pathname = usePathname();
  const [savedCount, setSavedCount] = useState<number>(0);
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];

  useEffect(() => {
    function updateCount() {
      try {
        const saved = JSON.parse(localStorage.getItem('pl_saved') || '[]');
        setSavedCount(Array.isArray(saved) ? saved.length : 0);
      } catch {
        setSavedCount(0);
      }
    }
    updateCount();
    window.addEventListener('storage', updateCount);
    window.addEventListener('pleadings_bookmark_updated', updateCount);
    return () => {
      window.removeEventListener('storage', updateCount);
      window.removeEventListener('pleadings_bookmark_updated', updateCount);
    };
  }, []);

  return (
    <header className="top">
      <div className="wrap">
        <Link href="/" className="logo" aria-label="Take by Pleadings home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png?v=2" alt="Take by Pleadings" width={54} height={38} />
        </Link>
        <nav className="dnav" aria-label="Main">
          <Link href="/" className={pathname === '/' ? 'on' : ''}>
            {ui.navHome}
          </Link>
          <Link href="/explore" className={pathname.startsWith('/explore') ? 'on' : ''}>
            {ui.navExplore}
          </Link>
          <Link href="/latest" className={pathname.startsWith('/latest') ? 'on' : ''}>
            {ui.navLatest}
          </Link>
          <Link href="/saved" className={pathname.startsWith('/saved') ? 'on' : ''}>
            {ui.navSaved}
          </Link>
          <Link href="/contribute" className={pathname.startsWith('/contribute') ? 'on' : ''}>
            {ui.navContribute}
          </Link>
          <Link href="/about" className={pathname.startsWith('/about') ? 'on' : ''}>
            {ui.navAbout}
          </Link>
        </nav>
        <div className="sp" />
        <LanguageToggle compact />
        <button
          type="button"
          className="ib"
          onClick={() => {
            if (onOpenSearch) onOpenSearch();
            else window.dispatchEvent(new CustomEvent('pleadings_open_search'));
          }}
          aria-label="Search"
        >
          <svg viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
        </button>
        <Link href="/saved" className="ib" aria-label="Saved cases">
          <svg viewBox="0 0 24 24">
            <path d="M6 3h12v18l-6-4-6 4z" />
          </svg>
          {savedCount > 0 && <span className="cnt">{savedCount}</span>}
        </Link>
      </div>
    </header>
  );
}
