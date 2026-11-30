'use client';

import React, { useState, useEffect, useRef } from 'react';
import type { CaseRecord } from '../lib/types.ts';
import CaseCard from './CaseCard.tsx';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  cases: CaseRecord[];
}

export default function SearchModal({ isOpen, onClose, cases }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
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
  const results = cases.filter((c) => {
    if (!q) return true;
    const searchable = `${c.t} ${c.c} ${c.n || ''} ${c.k || ''} ${c.l || ''} ${c.sum || ''}`.toLowerCase();
    return searchable.includes(q);
  });

  return (
    <div className={`sr ${isOpen ? 'show' : ''}`} role="dialog" aria-modal="true" aria-label="Search cases">
      <div className="bar">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        <input
          ref={inputRef}
          type="search"
          placeholder="Search cases, courts, topics or judgments…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
        />
        <button
          type="button"
          className="btn ghost"
          onClick={onClose}
          style={{ height: '38px', padding: '0 14px' }}
        >
          Done
        </button>
      </div>

      <div className="res">
        {results.length > 0 ? (
          <>
            <div className="rc" style={{ margin: '12px 0 6px' }}>
              <span>{results.length} results</span>
            </div>
            <div className="list">
              {results.map((c) => (
                <div key={c.s} onClick={onClose}>
                  <CaseCard caseRecord={c} />
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="empty">
            <h3>No matches</h3>
            <p>Try searching by case name, keyword, law or court.</p>
          </div>
        )}
      </div>
    </div>
  );
}
