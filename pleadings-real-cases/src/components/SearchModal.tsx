'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { CaseRecord } from '../lib/types';
import { CATEGORIES } from '../lib/types';
import CategoryArt from './CategoryArt';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  cases: CaseRecord[];
}

export default function SearchModal({ isOpen, onClose, cases }: SearchModalProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();
  const filtered = cases.filter((c) => {
    if (selectedCat && c.c !== selectedCat) return false;
    if (!q) return true;
    const searchable = `${c.t} ${c.c} ${c.n || ''} ${c.k || ''} ${c.l || ''} ${c.sum || ''} ${c.o || ''}`.toLowerCase();
    return searchable.includes(q);
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 md:pt-24 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#ffffff] rounded-2xl shadow-2xl border border-[var(--border)] overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-[var(--border)] flex items-center gap-3 bg-[var(--paper)]">
          <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" fill="none" strokeWidth="2" className="text-[var(--mute)] shrink-0">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            placeholder="Search cases, courts, topics, keywords or judgments…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent border-none text-base md:text-lg focus:outline-none text-[var(--ink)] placeholder-[var(--mute)]"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-xs uppercase font-medium text-[var(--mute)] hover:text-[var(--ink)] px-2 py-1"
            >
              Clear
            </button>
          )}
          <button
            onClick={onClose}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-[var(--border)] hover:bg-[#eae8e1] transition-colors"
          >
            Esc
          </button>
        </div>

        <div className="p-3 border-b border-[var(--border)] overflow-x-auto flex gap-1.5 scrollbar-none bg-[#fdfdfc]">
          <button
            onClick={() => setSelectedCat('')}
            className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition-colors ${
              !selectedCat ? 'bg-[var(--ink)] text-white font-medium' : 'bg-[#f0eee6] text-[var(--ink)] hover:bg-[#e4e2d8]'
            }`}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCat(cat === selectedCat ? '' : cat)}
              className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition-colors ${
                cat === selectedCat
                  ? 'bg-[var(--accent)] text-white font-medium'
                  : 'bg-[#f0eee6] text-[var(--ink)] hover:bg-[#e4e2d8]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto divide-y divide-[var(--border)] p-2">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--mute)]">
              No matching cases found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((c) => (
              <Link
                key={c.s}
                href={`/case/${c.s}`}
                onClick={onClose}
                className="flex items-start gap-4 p-3 hover:bg-[#f6f5ef] rounded-xl transition-colors group"
              >
                <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0 border border-[var(--border)] bg-[var(--paper)]">
                  <CategoryArt category={c.c} year={c.y} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[var(--mute)] mb-0.5">
                    <span className="font-medium text-[var(--accent)]">{c.c}</span>
                    <span>·</span>
                    <span>{c.y}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors truncate">
                    {c.t}
                  </h4>
                  <p className="text-xs text-[var(--mute)] line-clamp-1 mt-0.5">
                    {c.sum}
                  </p>
                </div>
              </Link>
            ))
          )}
        </div>

        <div className="p-3 bg-[var(--paper)] border-t border-[var(--border)] text-xs text-[var(--mute)] flex justify-between items-center">
          <span>{filtered.length} {filtered.length === 1 ? 'case' : 'cases'} available</span>
          <button
            onClick={() => {
              onClose();
              router.push(`/explore?q=${encodeURIComponent(query)}`);
            }}
            className="text-[var(--accent)] font-medium hover:underline"
          >
            Explore all in catalog →
          </button>
        </div>
      </div>
    </div>
  );
}
