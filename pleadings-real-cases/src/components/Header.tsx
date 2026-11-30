'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';

interface HeaderProps {
  onOpenSearch?: () => void;
}

export default function Header({ onOpenSearch }: HeaderProps) {
  const pathname = usePathname();
  const [savedCount, setSavedCount] = useState<number>(0);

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
        <Link href="/" className="logo" aria-label="Pleadings home">
          <Image
            src="/logo.png"
            alt="Pleadings"
            width={97}
            height={26}
            priority
            style={{ width: 'auto', height: '26px' }}
          />
        </Link>
        <nav className="dnav" aria-label="Main">
          <Link href="/" className={pathname === '/' ? 'active' : ''}>
            Home
          </Link>
          <Link href="/explore" className={pathname.startsWith('/explore') ? 'active' : ''}>
            Explore
          </Link>
          <Link href="/saved" className={pathname.startsWith('/saved') ? 'active' : ''}>
            Saved
          </Link>
          <Link href="/about" className={pathname.startsWith('/about') ? 'active' : ''}>
            About
          </Link>
          <Link href="/admin" className={pathname.startsWith('/admin') ? 'active' : ''}>
            Admin
          </Link>
        </nav>
        <div className="sp" />
        <button
          type="button"
          className="ib"
          onClick={() => {
            if (onOpenSearch) onOpenSearch();
            else window.dispatchEvent(new CustomEvent('pleadings_open_search'));
          }}
          aria-label="Search cases"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" fill="none" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
        </button>
        <Link href="/saved" className="ib relative" aria-label="Saved cases">
          <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" fill="none" strokeWidth="2">
            <path d="M6 3h12v18l-6-4-6 4z" />
          </svg>
          {savedCount > 0 && (
            <span className="cnt" aria-label={`${savedCount} saved cases`}>
              {savedCount}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
