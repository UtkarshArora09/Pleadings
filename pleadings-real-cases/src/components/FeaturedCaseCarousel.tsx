'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../lib/types';
import { estimateReadTime } from '../lib/readTime';
import { useLanguage } from './LanguageContext';
import { UI_COPY, translateCategory } from '../lib/hindiDictionary';
import { useTranslatedCase } from '../lib/useTranslatedCase';

interface FeaturedCaseCarouselProps {
  cases: CaseRecord[];
}

export default function FeaturedCaseCarousel({ cases }: FeaturedCaseCarouselProps) {
  const featuredPool = cases.slice(0, 6);
  const [activeIndex, setActiveIndex] = useState(0);
  const [phase, setPhase] = useState<'visible' | 'fading'>('visible');
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (featuredPool.length <= 1 || isPaused) return;

    let fadeTimer: ReturnType<typeof setTimeout>;
    const interval = setInterval(() => {
      setPhase('fading');
      fadeTimer = setTimeout(() => {
        setActiveIndex((prev) => (prev + 1) % featuredPool.length);
        setPhase('visible');
      }, 380);
    }, 5500);

    return () => {
      clearInterval(interval);
      if (fadeTimer) clearTimeout(fadeTimer);
    };
  }, [featuredPool.length, isPaused]);

  if (featuredPool.length === 0) return null;

  const active = featuredPool[activeIndex] || featuredPool[0];

  return (
    <FeaturedSlide
      active={active}
      featuredPool={featuredPool}
      activeIndex={activeIndex}
      phase={phase}
      setIsPaused={setIsPaused}
      goToSlide={(idx) => {
        if (idx === activeIndex) return;
        setPhase('fading');
        setTimeout(() => {
          setActiveIndex(idx);
          setPhase('visible');
        }, 280);
      }}
    />
  );
}

function FeaturedSlide({
  active,
  featuredPool,
  activeIndex,
  phase,
  setIsPaused,
  goToSlide,
}: {
  active: CaseRecord;
  featuredPool: CaseRecord[];
  activeIndex: number;
  phase: 'visible' | 'fading';
  setIsPaused: (b: boolean) => void;
  goToSlide: (idx: number) => void;
}) {
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];
  const translated = useTranslatedCase(active, lang);
  const readTime = estimateReadTime(active);

  return (
    <div
      style={{ position: 'relative' }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <Link
        className="feat"
        href={`/case/${active.s}`}
        style={{
          transition: 'opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1), transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Architectural notched inner gold corner frame */}
        <div className="feat-frame" aria-hidden="true">
          <span className="feat-corner tl" />
          <span className="feat-corner tr" />
          <span className="feat-corner bl" />
          <span className="feat-corner br" />
        </div>

        <span
          className="yr"
          aria-hidden="true"
          style={{
            opacity: phase === 'fading' ? 0 : 1,
            transition: 'opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {active.y}
        </span>

        {/* 3D engraved antique brass Scales of Justice illustration */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/scales-3d.jpg"
          alt=""
          aria-hidden="true"
          className="feat-scales"
        />

        <div
          className="feat-body"
          style={{
            position: 'relative',
            zIndex: 2,
            opacity: phase === 'fading' ? 0 : 1,
            transform: phase === 'fading' ? 'translateY(6px)' : 'translateY(0)',
            transition: 'opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1), transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <span className="feat-badge">{ui.featuredCase}</span>
          <h2>{translated.t}</h2>
          <p>{translated.sum}</p>
          <div className="meta" style={{ textTransform: 'none' }}>
            {translated.b || ui.supremeCourt} · {active.y} · {translateCategory(active.c, lang)} · {readTime} {ui.minRead}
          </div>
          <span className="rd">{ui.readTheCase} →</span>
        </div>
      </Link>

      {/* Subtle indicator pills for manual jump & visual rhythm */}
      {featuredPool.length > 1 && (
        <div
          aria-label="Featured case slides"
          style={{
            position: 'absolute',
            right: '28px',
            top: '26px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            zIndex: 4,
          }}
        >
          {featuredPool.map((c, idx) => (
            <button
              key={c.s}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                goToSlide(idx);
              }}
              aria-label={`Show featured case ${idx + 1}: ${c.t}`}
              aria-current={idx === activeIndex ? 'true' : undefined}
              style={{
                width: idx === activeIndex ? '20px' : '7px',
                height: '7px',
                borderRadius: '999px',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                backgroundColor: idx === activeIndex ? 'var(--gold)' : 'rgba(240, 217, 166, 0.28)',
                transition: 'width 0.35s ease, background-color 0.35s ease',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
