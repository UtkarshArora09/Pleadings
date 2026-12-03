'use client';

import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import type { CaseRecord } from '../../lib/types.ts';
import { CATEGORIES } from '../../lib/types.ts';
import { EVERYDAY_TOPICS, matchesSituationTopic, matchesSmartQuery } from '../../lib/situations.ts';
import { useLanguage } from '../../components/LanguageContext';
import { UI_COPY, translateCategory } from '../../lib/hindiDictionary';
import CaseCard from '../../components/CaseCard.tsx';

interface ExploreClientProps {
  cases: CaseRecord[];
}

export default function ExploreClient({ cases }: ExploreClientProps) {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('cat') || searchParams.get('category') || '';
  const initialQ = searchParams.get('q') || '';
  const initialTopic = searchParams.get('topic') || '';
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];

  const [query, setQuery] = useState(initialQ);
  const [selectedCat, setSelectedCat] = useState(initialCategory);
  const [selectedTopic, setSelectedTopic] = useState(initialTopic);
  const [selectedYear, setSelectedYear] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'oldest' | 'priority'>('latest');
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [visibleCount, setVisibleCount] = useState(6);

  const years = useMemo(() => {
    const set = new Set<number>();
    cases.forEach((c) => {
      if (c.y) set.add(c.y);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [cases]);

  const filtered = useMemo(() => {
    const res = cases.filter((c) => {
      if (selectedCat && c.c !== selectedCat) return false;
      if (selectedYear && String(c.y) !== selectedYear) return false;
      if (selectedTopic && !matchesSituationTopic(c, selectedTopic)) return false;
      if (query.trim() && !matchesSmartQuery(c, query)) return false;
      return true;
    });

    if (sortBy === 'latest') {
      res.sort((a, b) => (b.y || 0) - (a.y || 0));
    } else if (sortBy === 'oldest') {
      res.sort((a, b) => (a.y || 0) - (b.y || 0));
    } else {
      res.sort((a, b) => (a.p || 99) - (b.p || 99));
    }

    return res;
  }, [cases, query, selectedCat, selectedTopic, selectedYear, sortBy]);

  const paged = filtered.slice(0, visibleCount);

  function handleClear() {
    setQuery('');
    setSelectedCat('');
    setSelectedTopic('');
    setSelectedYear('');
    setSortBy('latest');
    setVisibleCount(6);
  }

  const hasFilters = Boolean(query || selectedCat || selectedTopic || selectedYear || sortBy !== 'latest');

  return (
    <div className="wrap pg">
      <div className="kick">{lang === 'hi' ? 'लाइब्रेरी' : 'The library'}</div>
      <h1>{ui.exploreCases}</h1>
      <p className="lead">
        {lang === 'hi'
          ? 'विषय, अधिकार, वर्ष और अदालत के अनुसार भारतीय मामलों को खोजें।'
          : 'Search and filter Indian landmark judgments by rights topic, category, year and court.'}
      </p>

      {/* Search bar + Filters button */}
      <div className="fbar">
        <div className="sbox">
          <svg viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input
            id="fq"
            placeholder={lang === 'hi' ? 'लाइब्रेरी में खोजें…' : 'Search in library…'}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(6);
            }}
            autoComplete="off"
            style={{ border: 'none', outline: 'none', width: '100%', font: 'inherit' }}
          />
        </div>
        <button
          type="button"
          className="fbtn"
          onClick={() => setShowFilterSheet(true)}
        >
          {lang === 'hi' ? 'फ़िल्टर' : 'Filters'}{hasFilters ? ' •' : ''}
        </button>
      </div>

      {/* Everyday Rights / Situation Topics */}
      <div style={{ marginTop: '14px' }}>
        <div style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--mute)', marginBottom: '6px' }}>
          {ui.everydayTopicsLabel}
        </div>
        <div className="chips" role="group" aria-label={ui.everydayTopicsLabel}>
          {EVERYDAY_TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`chip ${selectedTopic === t.id ? 'on' : ''}`}
              onClick={() => {
                setSelectedTopic(selectedTopic === t.id ? '' : t.id);
                setVisibleCount(6);
              }}
            >
              {lang === 'hi' ? t.labelHi : t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category chips */}
      <div style={{ marginTop: '8px' }}>
        <div className="chips" role="group" aria-label="Categories">
          {CATEGORIES.map((cat: string) => (
            <button
              key={cat}
              type="button"
              className={`chip ${selectedCat === cat ? 'on' : ''}`}
              onClick={() => {
                setSelectedCat(selectedCat === cat ? '' : cat);
                setVisibleCount(6);
              }}
            >
              {translateCategory(cat, lang)}
            </button>
          ))}
        </div>
      </div>

      {/* Result count & clear */}
      <div className="rc">
        <span>{filtered.length} cases</span>
        {hasFilters && (
          <button type="button" onClick={handleClear} style={{ textDecoration: 'underline' }}>
            Clear filters
          </button>
        )}
      </div>

      {/* Case list or empty */}
      {filtered.length > 0 ? (
        <>
          <div className="list">
            {paged.map((c) => (
              <CaseCard key={c.s} caseRecord={c} />
            ))}
          </div>
          {visibleCount < filtered.length && (
            <div style={{ textAlign: 'center', padding: '26px 0' }}>
              <button
                type="button"
                className="btn ghost"
                onClick={() => setVisibleCount((prev) => prev + 6)}
              >
                Load more
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="empty">
          <h3>No cases found</h3>
          <p>Try clearing your search or choosing a different category.</p>
          <button type="button" className="btn" onClick={handleClear}>
            Reset filters
          </button>
        </div>
      )}

      {/* Filter Bottom Sheet Modal */}
      <div
        className={`ov ${showFilterSheet ? 'show' : ''}`}
        onClick={() => setShowFilterSheet(false)}
      >
        <div
          className="sheet"
          onClick={(e) => e.stopPropagation()}
        >
          <h3>Filters</h3>

          <label className="fl2">Category</label>
          <select
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value)}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat: string) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <label className="fl2">Year</label>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
          >
            <option value="">All Years</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>

          <label className="fl2">Sort by</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
          >
            <option value="latest">Latest first</option>
            <option value="oldest">Oldest first</option>
            <option value="priority">Importance / Landmark</option>
          </select>

          <div style={{ display: 'flex', gap: '10px', marginTop: '22px' }}>
            <button
              type="button"
              className="btn"
              style={{ flex: 1 }}
              onClick={() => setShowFilterSheet(false)}
            >
              Apply
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                handleClear();
                setShowFilterSheet(false);
              }}
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
