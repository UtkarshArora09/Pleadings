'use client';

import React from 'react';
import Link from 'next/link';
import { EVERYDAY_TOPICS, CATEGORY_CARDS } from '../lib/situations';
import { useLanguage } from './LanguageContext';
import { UI_COPY, translateCategory } from '../lib/hindiDictionary';

export default function SituationsSection() {
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];

  return (
    <>
      {/* Explore by Situation */}
      <section className="s" aria-label={ui.exploreBySituation}>
        <div className="sh">
          <div>
            <h2>{ui.exploreBySituation}</h2>
            <p style={{ color: 'var(--mute)', margin: '4px 0 0', fontSize: '15px' }}>
              {ui.exploreBySituationLead}
            </p>
          </div>
          <Link href="/explore">{ui.allCases} →</Link>
        </div>

        <div className="topic-grid" role="list" aria-label={ui.everydayTopicsLabel}>
          {EVERYDAY_TOPICS.map((topic) => (
            <Link
              key={topic.id}
              role="listitem"
              href={`/explore?topic=${encodeURIComponent(topic.id)}`}
              className="topic-card"
            >
              <div className="topic-title">
                {lang === 'hi' ? topic.labelHi : topic.label}
                <span aria-hidden="true">→</span>
              </div>
              <p className="topic-sub">
                {lang === 'hi' ? topic.taglineHi : topic.tagline}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Explore by Category (Matching Situation Card Grid Design) */}
      <section className="s" aria-label={ui.exploreByCategory}>
        <div className="sh">
          <div>
            <h2>{ui.exploreByCategory}</h2>
            <p style={{ color: 'var(--mute)', margin: '4px 0 0', fontSize: '15px' }}>
              {lang === 'hi'
                ? 'कानूनी क्षेत्र के अनुसार सभी प्रमुख निर्णय देखें।'
                : 'Browse landmark judgments organised by area of Indian law.'}
            </p>
          </div>
          <Link href="/explore">{ui.allCases} →</Link>
        </div>

        <div className="topic-grid" role="list" aria-label={ui.exploreByCategory}>
          {CATEGORY_CARDS.map((cat) => (
            <Link
              key={cat.id}
              role="listitem"
              href={`/explore?cat=${encodeURIComponent(cat.id)}`}
              className="topic-card"
            >
              <div className="topic-title">
                {translateCategory(cat.id, lang)}
                <span aria-hidden="true">→</span>
              </div>
              <p className="topic-sub">
                {lang === 'hi' ? cat.taglineHi : cat.tagline}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
