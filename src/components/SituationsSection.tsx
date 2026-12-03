'use client';

import React from 'react';
import Link from 'next/link';
import { EVERYDAY_TOPICS, SITUATION_QUESTIONS } from '../lib/situations';
import { useLanguage } from './LanguageContext';
import { UI_COPY } from '../lib/hindiDictionary';

export default function SituationsSection() {
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];

  return (
    <section className="s" aria-label={ui.exploreBySituation}>
      <div className="sh">
        <div>
          <h2>{ui.exploreBySituation}</h2>
          <p style={{ color: 'var(--mute)', margin: '4px 0 0', fontSize: '15px' }}>
            {ui.exploreBySituationLead}
          </p>
        </div>
        <Link href="/explore">{ui.allCases}</Link>
      </div>

      {/* Expanded Everyday Rights Topics */}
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

      {/* Common Real-Life Legal Questions */}
      <div style={{ marginTop: '14px' }}>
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
  );
}
