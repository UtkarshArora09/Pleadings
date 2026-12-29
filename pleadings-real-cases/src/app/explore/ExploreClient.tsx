'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { CaseRecord } from '../../lib/types.ts';
import { CATEGORIES } from '../../lib/types.ts';
import { EVERYDAY_TOPICS, matchesSituationTopic, matchesSmartQuery } from '../../lib/situations.ts';
import { useLanguage } from '../../components/LanguageContext';
import { UI_COPY, translateCategory } from '../../lib/hindiDictionary';
import CaseCard from '../../components/CaseCard.tsx';
import IndianKanoonBadge from '../../components/IndianKanoonBadge.tsx';
import KickerRosette from '../../components/KickerRosette.tsx';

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
  const [ikResults, setIkResults] = useState<CaseRecord[]>([]);
  const [ikLoading, setIkLoading] = useState(false);
  const [ikError, setIkError] = useState<string | null>(null);
  const [ikSearchedQuery, setIkSearchedQuery] = useState('');

  async function searchIndianKanoonFallback(explicitQuery?: string) {
    const clean = (explicitQuery ?? query).trim();
    if (clean.length < 3) {
      setIkError('Enter at least 3 characters to search Indian Kanoon.');
      return;
    }
    setIkLoading(true);
    setIkError(null);
    setIkSearchedQuery(clean);
    try {
      const res = await fetch(`/api/indiankanoon/search?q=${encodeURIComponent(clean)}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Could not fetch Indian Kanoon results.');
      }
      setIkResults(Array.isArray(json.results) ? json.results : []);
    } catch (err: any) {
      setIkError(err?.message || 'Indian Kanoon search failed.');
      setIkResults([]);
    } finally {
      setIkLoading(false);
    }
  }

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
  const directoryCases = useMemo(
    () => [...cases].sort((a, b) => a.t.localeCompare(b.t)),
    [cases]
  );

  function handleClear() {
    setQuery('');
    setSelectedCat('');
    setSelectedTopic('');
    setSelectedYear('');
    setSortBy('latest');
    setVisibleCount(6);
    setIkResults([]);
    setIkError(null);
    setIkSearchedQuery('');
  }

  const hasFilters = Boolean(query || selectedCat || selectedTopic || selectedYear || sortBy !== 'latest');

  return (
    <div className="wrap pg">
      <div className="kick">
        <KickerRosette />
        <span>{lang === 'hi' ? 'लाइब्रेरी' : 'The library'}</span>
        <KickerRosette />
      </div>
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
              if (ikSearchedQuery && e.target.value.trim() !== ikSearchedQuery) {
                setIkResults([]);
                setIkError(null);
                setIkSearchedQuery('');
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && filtered.length === 0 && query.trim().length >= 3) {
                e.preventDefault();
                void searchIndianKanoonFallback(query);
              }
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

      {/* Clear filters */}
      {hasFilters && (
        <div className="rc" style={{ justifyContent: 'flex-end' }}>
          <button type="button" onClick={handleClear} style={{ textDecoration: 'underline' }}>
            {lang === 'hi' ? 'फ़िल्टर हटाएँ' : 'Clear filters'}
          </button>
        </div>
      )}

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
          {query.trim().length >= 3 && (
            <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--line)' }}>
              <button
                type="button"
                className="btn ghost"
                disabled={ikLoading}
                onClick={() => void searchIndianKanoonFallback(query)}
              >
                {ikLoading
                  ? 'Searching Indian Kanoon…'
                  : `Didn’t find it? Search Indian Kanoon archives for “${query.trim()}” →`}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="empty">
          <h3>
            {selectedCat
              ? lang === 'hi'
                ? 'इस श्रेणी में कोई मामला उपलब्ध नहीं है'
                : 'No case available in this category'
              : lang === 'hi'
              ? 'कोई मामला नहीं मिला'
              : 'No cases found in library'}
          </h3>
          <p>
            {selectedCat
              ? lang === 'hi'
                ? 'इस श्रेणी में अभी तक कोई केस अपलोड नहीं किया गया है।'
                : 'No cases have been uploaded in this category yet.'
              : query.trim().length >= 3
              ? 'You can fetch this judgment directly from Indian Kanoon and read it in Take by Pleadings style.'
              : lang === 'hi'
              ? 'कृपया खोज साफ़ करें या दूसरी श्रेणी चुनें।'
              : 'Try clearing your search or choosing a different category.'}
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            {query.trim().length >= 3 && !selectedCat && (
              <button
                type="button"
                className="btn"
                disabled={ikLoading}
                onClick={() => void searchIndianKanoonFallback(query)}
              >
                {ikLoading ? 'Searching Indian Kanoon…' : `Search Indian Kanoon for “${query.trim()}”`}
              </button>
            )}
            <button type="button" className="btn ghost" onClick={handleClear}>
              {lang === 'hi' ? 'सभी केस देखें' : 'Reset filters'}
            </button>
          </div>
        </div>
      )}

      {ikError && (
        <div style={{ marginTop: '16px', padding: '12px 14px', border: '1px solid var(--line)', borderRadius: '8px', color: 'var(--acc)', fontSize: '13.5px' }}>
          {ikError}
        </div>
      )}

      {ikSearchedQuery && !ikLoading && !ikError && (
        <section style={{ marginTop: '24px' }} aria-label="Indian Kanoon fallback results">
          <IndianKanoonBadge label={`Indian Kanoon archive results for “${ikSearchedQuery}”`} />
          {ikResults.length > 0 ? (
            <div className="list" style={{ marginTop: '10px' }}>
              {ikResults.map((c) => (
                <CaseCard key={c.s} caseRecord={c} />
              ))}
            </div>
          ) : (
            <p style={{ marginTop: '12px', color: 'var(--mute)', fontSize: '14px' }}>
              No matching judgments found on Indian Kanoon for &ldquo;{ikSearchedQuery}&rdquo;.
            </p>
          )}
        </section>
      )}

      {/* Complete A-Z Landmark Cases Index (Direct internal links for readers & search crawlers) */}
      <nav
        aria-label="Complete landmark cases directory"
        style={{
          marginTop: '36px',
          paddingTop: '24px',
          borderTop: '1px solid var(--line)',
        }}
      >
        <div className="sh" style={{ marginBottom: '12px' }}>
          <h2 style={{ fontSize: '20px' }}>
            {lang === 'hi' ? 'सभी प्रमुख मामलों की सूची (A–Z)' : 'Complete case directory'}
          </h2>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '8px 20px',
            fontSize: '13.5px',
            lineHeight: 1.45,
          }}
        >
          {directoryCases.map((item) => (
            <Link
              key={item.s}
              href={`/case/${item.s}`}
              style={{
                color: 'var(--ink)',
                padding: '4px 0',
                borderBottom: '1px dashed var(--line)',
                display: 'flex',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span>{item.t}</span>
              <span style={{ color: 'var(--mute)', flexShrink: 0 }}>{item.y}</span>
            </Link>
          ))}
        </div>
      </nav>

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
