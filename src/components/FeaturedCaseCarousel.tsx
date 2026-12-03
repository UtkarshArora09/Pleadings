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
        {/* Background cover photo with smooth fade */}
        {active.img && (
          <div
            style={{
              position: 'absolute',
              right: 0,
              top: 0,
              bottom: 0,
              width: '48%',
              opacity: phase === 'fading' ? 0 : 0.24,
              backgroundImage: `url(${active.img})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              pointerEvents: 'none',
              maskImage: 'linear-gradient(to right, transparent, black)',
              WebkitMaskImage: 'linear-gradient(to right, transparent, black)',
              transition: 'opacity 0.55s ease',
            }}
          />
        )}

        <div
          style={{
            opacity: phase === 'fading' ? 0 : 1,
            transform: phase === 'fading' ? 'translateY(6px)' : 'translateY(0)',
            transition: 'opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1), transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <span className="yr" aria-hidden="true">
            {active.y}
          </span>
          <div className="kick">{ui.featuredCase}</div>
          <h2>{translated.t}</h2>
          <p>{translated.sum}</p>
          <div className="meta" style={{ textTransform: 'none' }}>
            {translated.b || ui.supremeCourt} · {active.y} · {translateCategory(active.c, lang)} · {readTime} {ui.minRead}
          </div>
          <span className="rd">{ui.readTheCase}</span>
        </div>
      </Link>

      {/* Subtle indicator pills for manual jump & visual rhythm */}
      {featuredPool.length > 1 && (
        <div
          aria-label="Featured case slides"
          style={{
            position: 'absolute',
            right: '22px',
            bottom: '20px',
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
                backgroundColor: idx === activeIndex ? 'var(--acc)' : 'rgba(255, 255, 255, 0.28)',
                transition: 'width 0.35s ease, background-color 0.35s ease',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
