'use client';

import React from 'react';
import Link from 'next/link';
import { SITUATION_QUESTIONS } from '../lib/situations';
import { useLanguage } from './LanguageContext';
import { UI_COPY } from '../lib/hindiDictionary';

export default function HomeLowerSections() {
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];

  return (
    <>
      {/* Common Real-Life Legal Questions */}
      <section className="s" aria-label={lang === 'hi' ? 'सामान्य कानूनी सवाल' : 'Common legal questions'}>
        <div className="sh">
          <h2>{lang === 'hi' ? 'अक्सर पूछे जाने वाले कानूनी सवाल' : 'Common legal questions'}</h2>
          <Link href="/explore">{ui.allCases} →</Link>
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
