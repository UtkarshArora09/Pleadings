'use client';

import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import type { CaseRecord } from '../../lib/types';
import { CATEGORIES } from '../../lib/types';
import CaseCard from '../../components/CaseCard';

interface ExploreClientProps {
  cases: CaseRecord[];
}

export default function ExploreClient({ cases }: ExploreClientProps) {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category') || '';
  const initialQ = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQ);
  const [selectedCat, setSelectedCat] = useState(initialCategory);
  const [selectedYear, setSelectedYear] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'oldest' | 'priority'>('latest');

  const years = useMemo(() => {
    const set = new Set<number>();
    cases.forEach((c) => {
      if (c.y) set.add(c.y);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [cases]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let res = cases.filter((c) => {
      if (selectedCat && c.c !== selectedCat) return false;
      if (selectedYear && String(c.y) !== selectedYear) return false;
      if (!q) return true;
      const searchable = `${c.t} ${c.c} ${c.n || ''} ${c.k || ''} ${c.l || ''} ${c.sum || ''} ${c.o || ''} ${c.w || ''}`.toLowerCase();
      return searchable.includes(q);
    });

    if (sortBy === 'latest') {
      res.sort((a, b) => (b.y || 0) - (a.y || 0));
    } else if (sortBy === 'oldest') {
      res.sort((a, b) => (a.y || 0) - (b.y || 0));
    } else {
      res.sort((a, b) => (a.p || 99) - (b.p || 99));
    }

    return res;
  }, [cases, query, selectedCat, selectedYear, sortBy]);

  function handleClear() {
    setQuery('');
    setSelectedCat('');
    setSelectedYear('');
    setSortBy('latest');
  }

  const hasActiveFilters = Boolean(query || selectedCat || selectedYear || sortBy !== 'latest');

  return (
    <div>
      {/* Search Input Bar */}
      <div className="relative mb-6">
        <div className="sbox w-full flex items-center gap-3">
          <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" strokeWidth="2" className="text-[var(--mute)] shrink-0">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input
            type="text"
            placeholder="Search by keyword, case name, article, citation, or legal concept…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent border-none text-base focus:outline-none text-[var(--ink)] placeholder-[var(--mute)]"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-xs uppercase font-medium text-[var(--mute)] hover:text-[var(--ink)] px-2"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Chips */}
      <div className="chips mb-6" role="group" aria-label="Filter by category">
        <button
          onClick={() => setSelectedCat('')}
          className={`chip ${!selectedCat ? 'on' : ''}`}
        >
          All Categories
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCat(cat === selectedCat ? '' : cat)}
            className={`chip ${cat === selectedCat ? 'on' : ''}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Secondary Controls: Year & Sorting */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-4 border-b border-[var(--line)]">
        <div className="flex items-center gap-3 text-sm">
          <span className="text-[var(--mute)]">Filter by Year:</span>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="bg-[var(--soft)] border border-[var(--line)] text-[var(--ink)] rounded-lg px-2.5 py-1 text-sm focus:outline-none"
          >
            <option value="">All Years</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              onClick={handleClear}
              className="text-xs text-[var(--acc)] font-medium hover:underline ml-2"
            >
              Reset filters
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-sm">
          <span className="text-[var(--mute)]">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-[var(--soft)] border border-[var(--line)] text-[var(--ink)] rounded-lg px-2.5 py-1 text-sm focus:outline-none"
          >
            <option value="latest">Latest First</option>
            <option value="oldest">Oldest First</option>
            <option value="priority">Editorial Importance</option>
          </select>
        </div>
      </div>

      {/* Results Count */}
      <div className="text-xs uppercase tracking-wider text-[var(--mute)] font-medium mb-6">
        Showing {filtered.length} {filtered.length === 1 ? 'judgment story' : 'judgment stories'}
      </div>

      {/* Case Grid */}
      {filtered.length === 0 ? (
        <div className="p-16 text-center bg-[var(--soft)] rounded-2xl border border-[var(--line)]">
          <h3 className="text-xl font-normal text-[var(--ink)] mb-2">No matching cases found</h3>
          <p className="text-sm text-[var(--mute)] max-w-md mx-auto mb-6">
            We couldn&apos;t find any judgments matching your active search and category filters.
          </p>
          <button onClick={handleClear} className="btn ghost">
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="list g">
          {filtered.map((c) => (
            <CaseCard key={c.s} caseRecord={c} />
          ))}
        </div>
      )}
    </div>
  );
}
