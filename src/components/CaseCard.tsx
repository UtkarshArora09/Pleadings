'use client';

import React from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../lib/types.ts';
import { estimateReadTime } from '../lib/readTime.ts';
import { useLanguage } from './LanguageContext';
import { UI_COPY, translateCategory } from '../lib/hindiDictionary';
import { useTranslatedCase } from '../lib/useTranslatedCase';
import CategoryArt from './CategoryArt';

interface CaseCardProps {
  caseRecord: CaseRecord;
}

export default function CaseCard({ caseRecord }: CaseCardProps) {
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];
  const translated = useTranslatedCase(caseRecord, lang);
  const readTime = estimateReadTime(caseRecord);
  const snippet = lang === 'hi' ? translated.sum : (caseRecord.catalog_blurb || caseRecord.sum);

  const courtLabel =
    caseRecord.b && !/^supreme court of india$/i.test(caseRecord.b.trim())
      ? caseRecord.b
      : ui.supremeCourt;

  return (
    <Link className="card" href={`/case/${caseRecord.s}`}>
      <div>
        <div className="cat">{translateCategory(caseRecord.c, lang)}</div>
        <h3>{translated.t}</h3>
        <p>{snippet}</p>
        <div className="meta">
          {courtLabel} · {caseRecord.y} · {readTime} {ui.minRead}
        </div>
      </div>
      <div className="th">
        {caseRecord.img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={caseRecord.img} alt="" loading="lazy" />
        ) : (
          <CategoryArt category={caseRecord.c} year={caseRecord.y} />
        )}
      </div>
    </Link>
  );
}
