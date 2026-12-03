'use client';

import React from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../lib/types';
import type { WhatThisMeansBreakdown } from '../lib/whatThisMeans';
import { useLanguage } from './LanguageContext';
import { UI_COPY, translateCategory } from '../lib/hindiDictionary';

interface WhatThisMeansBoxProps {
  caseRecord: CaseRecord;
  breakdown: WhatThisMeansBreakdown;
  showHeaderCaseMeta?: boolean;
  caseUrl?: string;
}

export default function WhatThisMeansBox({
  caseRecord,
  breakdown,
  showHeaderCaseMeta = false,
  caseUrl,
}: WhatThisMeansBoxProps) {
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];

  return (
    <section className="wtm" aria-label={ui.whatMeansTitle}>
      <div className="wtm-head">
        <div>
          <span className="wtm-eyebrow">{ui.whatMeansTitle}</span>
          {showHeaderCaseMeta ? (
            <h3 className="wtm-case-title">
              {caseRecord.t}{' '}
              <span className="wtm-cat-tag">
                {translateCategory(caseRecord.c, lang)} · {caseRecord.y}
              </span>
            </h3>
          ) : (
            <h2 className="wtm-title">{ui.whatMeansSub}</h2>
          )}
        </div>
        {caseUrl && (
          <Link href={caseUrl} className="wtm-read-link">
            {ui.readFullCase}
          </Link>
        )}
      </div>

      <div className="wtm-grid">
        <div className="wtm-cell">
          <div className="wtm-lbl">{ui.factsLabel}</div>
          <p>{breakdown.facts}</p>
        </div>
        <div className="wtm-cell">
          <div className="wtm-lbl">{ui.questionLabel}</div>
          <p className="wtm-q">{breakdown.question}</p>
        </div>
        <div className="wtm-cell wtm-cell-full">
          <div className="wtm-lbl">{ui.decisionLabel}</div>
          <p>{breakdown.decision}</p>
        </div>
      </div>

      <div className="wtm-life">
        <div className="wtm-life-lbl">{ui.dailyLifeLabel}</div>
        <p className="wtm-life-text">{breakdown.dailyLife}</p>
      </div>
    </section>
  );
}
