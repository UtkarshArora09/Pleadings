'use client';

import React, { useState, useMemo } from 'react';
import type { CaseRecord } from '../lib/types';
import { useLanguage } from './LanguageContext';
import { UI_COPY, translateCategory } from '../lib/hindiDictionary';
import { useTranslatedCase } from '../lib/useTranslatedCase';
import WhatThisMeansBox from './WhatThisMeansBox';

interface HomeSampleSectionProps {
  cases: CaseRecord[];
}

const SAMPLE_SLUGS = [
  'maneka-gandhi-article-21',
  'arnesh-kumar-arrest',
  'puttaswamy-privacy',
];

export default function HomeSampleSection({ cases }: HomeSampleSectionProps) {
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];

  const sampleCases = useMemo(() => {
    const picked: CaseRecord[] = [];
    for (const slug of SAMPLE_SLUGS) {
      const found = cases.find((c) => c.s === slug);
      if (found) picked.push(found);
    }
    if (picked.length === 0 && cases.length > 0) {
      picked.push(...cases.slice(0, 3));
    }
    return picked;
  }, [cases]);

  const [activeIdx, setActiveIdx] = useState(0);
  const current = sampleCases[activeIdx] || sampleCases[0];

  if (!current) return null;

  return <HomeSampleInner cases={sampleCases} activeIdx={activeIdx} setActiveIdx={setActiveIdx} current={current} ui={ui} lang={lang} />;
}

function HomeSampleInner({
  cases,
  activeIdx,
  setActiveIdx,
  current,
  ui,
  lang,
}: {
  cases: CaseRecord[];
  activeIdx: number;
  setActiveIdx: (n: number) => void;
  current: CaseRecord;
  ui: (typeof UI_COPY)['en'] | (typeof UI_COPY)['hi'];
  lang: 'en' | 'hi';
}) {
  const translated = useTranslatedCase(current, lang);

  return (
    <section className="s">
      <div className="sh" style={{ flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <span className="kick" style={{ display: 'block', marginBottom: '4px' }}>
            {ui.sampleBadge}
          </span>
          <h2>{ui.whatMeansTitle}</h2>
        </div>
        {cases.length > 1 && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {cases.map((item, idx) => (
              <button
                key={item.s}
                type="button"
                className={`chip ${idx === activeIdx ? 'on' : ''}`}
                style={{ padding: '6px 12px', fontSize: '12.5px' }}
                onClick={() => setActiveIdx(idx)}
              >
                {item.t.split(/\s+v\.?\s+/i)[0].replace(/\(Retd\.?\)/i, '').trim()} ({translateCategory(item.c, lang).split(' ')[0]})
              </button>
            ))}
          </div>
        )}
      </div>

      <p style={{ color: 'var(--mute)', margin: '0 0 16px', fontSize: '15px' }}>
        {ui.whatMeansSub}
        {translated.isTranslating ? ` · ${ui.translatingNotice}` : ''}
      </p>

      <WhatThisMeansBox
        caseRecord={{ ...current, t: translated.t }}
        breakdown={translated.breakdown}
        showHeaderCaseMeta
        caseUrl={`/case/${current.s}`}
      />
    </section>
  );
}
