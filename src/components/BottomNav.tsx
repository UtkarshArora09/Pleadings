'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from './LanguageContext';
import { UI_COPY } from '../lib/hindiDictionary';

export default function BottomNav() {
  const pathname = usePathname();
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];

  return (
    <nav className="bottom" aria-label="Mobile Navigation">
      <Link href="/" className={`bn ${pathname === '/' ? 'on' : ''}`}>
        <svg viewBox="0 0 24 24">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
        <span>{ui.navHome}</span>
      </Link>
      <Link href="/explore" className={`bn ${pathname.startsWith('/explore') ? 'on' : ''}`}>
        <svg viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <span>{ui.navExplore}</span>
      </Link>
      <Link href="/latest" className={`bn ${pathname.startsWith('/latest') ? 'on' : ''}`}>
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 7 12 12 15 14" />
        </svg>
        <span>{ui.navLatest}</span>
      </Link>
      <Link href="/saved" className={`bn ${pathname.startsWith('/saved') ? 'on' : ''}`}>
        <svg viewBox="0 0 24 24">
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
        <span>{ui.navSaved}</span>
      </Link>
      <Link href="/about" className={`bn ${pathname.startsWith('/about') ? 'on' : ''}`}>
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <span>{ui.navAbout}</span>
      </Link>
    </nav>
  );
}
