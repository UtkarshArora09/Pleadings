'use client';

import React, { useState, useEffect, useRef } from 'react';
import type { CaseRecord } from '../lib/types.ts';
import CaseCard from './CaseCard.tsx';
import IndianKanoonBadge from './IndianKanoonBadge.tsx';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  cases: CaseRecord[];
}

export default function SearchModal({ isOpen, onClose, cases }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [ikResults, setIkResults] = useState<CaseRecord[]>([]);
  const [ikLoading, setIkLoading] = useState(false);
  const [ikError, setIkError] = useState<string | null>(null);
  const [ikSearchedQuery, setIkSearchedQuery] = useState('');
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

  async function searchIndianKanoonFallback(explicitQuery?: string) {
    const clean = (explicitQuery ?? query).trim();
    if (clean.length < 3) {
      setIkError('Enter at least 3 characters to search Indian Kanoon archives.');
      return;
    }

    setIkLoading(true);
    setIkError(null);
    setIkSearchedQuery(clean);

    try {
      const res = await fetch(`/api/indiankanoon/search?q=${encodeURIComponent(clean)}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Could not fetch results from Indian Kanoon.');
      }
      setIkResults(Array.isArray(json.results) ? json.results : []);
    } catch (err: any) {
      setIkError(err?.message || 'Indian Kanoon archive search unavailable right now.');
      setIkResults([]);
    } finally {
      setIkLoading(false);
    }
  }

  return (
    <div className={`sr ${isOpen ? 'show' : ''}`} role="dialog" aria-modal="true" aria-label="Search cases">
      <form
        className="bar"
        onSubmit={(e) => {
          e.preventDefault();
          if (results.length === 0 && q.length >= 3) {
            void searchIndianKanoonFallback(query);
          }
        }}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        <input
          ref={inputRef}
          type="search"
          placeholder="Search cases, courts, topics or judgments…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (ikSearchedQuery && e.target.value.trim() !== ikSearchedQuery) {
              setIkResults([]);
              setIkError(null);
              setIkSearchedQuery('');
            }
          }}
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
      </form>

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
            {q.length >= 3 && (
              <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--line)' }}>
                <button
                  type="button"
                  className="btn ghost"
                  disabled={ikLoading}
                  onClick={() => void searchIndianKanoonFallback(query)}
                >
                  {ikLoading
                    ? 'Searching Indian Kanoon…'
                    : `Not in our library? Search Indian Kanoon for "${query.trim()}" →`}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="empty">
            <h3>No matches in our curated library</h3>
            <p>
              {q.length >= 3
                ? 'Search across official Indian Kanoon court archives and view it formatted in Take by Pleadings style.'
                : 'Try searching by case name, keyword, law or court (at least 3 characters for Indian Kanoon).'}
            </p>
            {q.length >= 3 && (
              <button
                type="button"
                className="btn"
                disabled={ikLoading}
                onClick={() => void searchIndianKanoonFallback(query)}
              >
                {ikLoading ? 'Searching Indian Kanoon…' : `Search Indian Kanoon for "${query.trim()}"`}
              </button>
            )}
          </div>
        )}

        {ikError && (
          <div style={{ marginTop: '16px', padding: '12px 14px', border: '1px solid var(--line)', borderRadius: '8px', color: 'var(--acc)', fontSize: '13.5px' }}>
            {ikError}
          </div>
        )}

        {ikSearchedQuery && !ikLoading && !ikError && (
          <div style={{ marginTop: '20px' }}>
            <IndianKanoonBadge compact label={`Archive results for "${ikSearchedQuery}"`} />
            {ikResults.length > 0 ? (
              <div className="list" style={{ marginTop: '8px' }}>
                {ikResults.map((c) => (
                  <div key={c.s} onClick={onClose}>
                    <CaseCard caseRecord={c} />
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ marginTop: '12px', color: 'var(--mute)', fontSize: '14px' }}>
                No matching judgments found on Indian Kanoon for &ldquo;{ikSearchedQuery}&rdquo;.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
