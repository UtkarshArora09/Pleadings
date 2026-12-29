'use client';

import React from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../lib/types';
import CaseCard from './CaseCard';
import { useLanguage } from './LanguageContext';
import { UI_COPY } from '../lib/hindiDictionary';

interface LatestCasesSectionProps {
  latest: CaseRecord[];
}

export default function LatestCasesSection({ latest }: LatestCasesSectionProps) {
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];

  return (
    <section className="s">
      <div className="sh">
        <h2>{ui.latestCases}</h2>
        <Link href="/explore">{ui.allCases} →</Link>
      </div>
      <div className="list g">
        {latest.map((c) => (
          <CaseCard key={c.s} caseRecord={c} />
        ))}
      </div>
    </section>
  );
}
