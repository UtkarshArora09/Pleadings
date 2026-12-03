'use client';

import React from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../lib/types';
import { SITUATION_QUESTIONS } from '../lib/situations';
import CaseCard from './CaseCard';
import { useLanguage } from './LanguageContext';
import { UI_COPY } from '../lib/hindiDictionary';

interface HomeLowerSectionsProps {
  latest: CaseRecord[];
}

export default function HomeLowerSections({ latest }: HomeLowerSectionsProps) {
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];

  return (
    <>
      {/* Latest Case Stories */}
      <section className="s">
        <div className="sh">
          <h2>{ui.latestCases}</h2>
          <Link href="/explore">{ui.allCases}</Link>
        </div>
        <div className="list g">
          {latest.map((c) => (
            <CaseCard key={c.s} caseRecord={c} />
          ))}
        </div>
      </section>

      {/* Common Real-Life Legal Questions (moved where categories previously sat) */}
      <section className="s" aria-label={lang === 'hi' ? 'सामान्य कानूनी सवाल' : 'Common legal questions'}>
        <div className="sh">
          <h2>{lang === 'hi' ? 'अक्सर पूछे जाने वाले कानूनी सवाल' : 'Common legal questions'}</h2>
          <Link href="/explore">{ui.allCases}</Link>
        </div>
        <div>
          {SITUATION_QUESTIONS.map((item) => (
            <Link
              key={item.query}
              className="q"
              href={
                item.topic
                  ? `/explore?topic=${encodeURIComponent(item.topic)}&q=${encodeURIComponent(item.query)}`
                  : `/explore?q=${encodeURIComponent(item.query)}`
              }
            >
              <span>{lang === 'hi' ? item.questionHi : item.question}</span>
              <span>›</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Call to Action & About Section */}
      <div className="about-s">
        <h2>{ui.aboutTitle}</h2>
        <p>{ui.aboutBody}</p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Link className="btn" href="/contribute">
            {ui.contributeCase}
          </Link>
          <Link className="btn ghost" href="/about">
            {ui.readMore}
          </Link>
        </div>
      </div>
    </>
  );
}
