'use client';

import React from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../lib/types';
import { CATEGORIES } from '../lib/types';
import CaseCard from './CaseCard';
import { useLanguage } from './LanguageContext';
import { UI_COPY, translateCategory } from '../lib/hindiDictionary';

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

      {/* Explore by Category */}
      <section className="s">
        <div className="sh">
          <h2>{ui.exploreByCategory}</h2>
        </div>
        <div className="chips" role="group" aria-label={ui.exploreByCategory}>
          {CATEGORIES.map((cat: string) => (
            <Link key={cat} className="chip" href={`/explore?cat=${encodeURIComponent(cat)}`}>
              {translateCategory(cat, lang)}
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
