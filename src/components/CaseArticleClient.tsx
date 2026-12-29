'use client';

import React from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../lib/types.ts';
import CategoryArt from './CategoryArt';
import CaseCard from './CaseCard';
import { WhatChangedSince } from './WhatChangedSince';
import { ReportErrorButton } from './ReportErrorButton';
import WhatThisMeansBox from './WhatThisMeansBox';
import CaseReaderClient from '../app/case/[slug]/CaseReaderClient';
import { useLanguage } from './LanguageContext';
import { UI_COPY, translateCategory } from '../lib/hindiDictionary';
import { useTranslatedCase } from '../lib/useTranslatedCase';
import IndianKanoonBadge from './IndianKanoonBadge';

interface CaseArticleClientProps {
  caseRecord: CaseRecord;
  relatedCases: CaseRecord[];
  judgmentUrl: string;
  readTime: number;
}

export default function CaseArticleClient({
  caseRecord,
  relatedCases,
  judgmentUrl,
  readTime,
}: CaseArticleClientProps) {
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];
  const translated = useTranslatedCase(caseRecord, lang);
  const courtLabel =
    caseRecord.court ||
    (caseRecord.b && !/^supreme court of india$/i.test(caseRecord.b.trim())
      ? caseRecord.b
      : ui.supremeCourt);

  return (
    <div className="wrap">
      <div className="cols">
        <article className="cs">
          {/* Header Action Bar */}
          <CaseReaderClient caseRecord={caseRecord} />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div className="cat">{translateCategory(caseRecord.c, lang)}</div>
            {translated.isTranslating && (
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--acc)',
                  background: 'var(--soft)',
                  border: '1px solid var(--line)',
                  borderRadius: '999px',
                  padding: '3px 10px',
                }}
              >
                {ui.translatingNotice}
              </span>
            )}
          </div>

          <h1>{translated.t}</h1>
          <p className="by">
            {courtLabel} · {caseRecord.d || caseRecord.y} · {readTime} {ui.minRead}
          </p>
          {caseRecord.n && <p className="by" style={{ marginTop: '2px' }}>{caseRecord.n}</p>}
          {translated.o && <span className="verdict">{translated.o}</span>}

          {/* Cover Art / Image */}
          <div className="cover">
            {caseRecord.img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={caseRecord.img} alt={caseRecord.t} loading="lazy" />
            ) : (
              <CategoryArt category={caseRecord.c} year={caseRecord.y} />
            )}
          </div>

          {/* 60 Seconds Summary (curated library cases only) */}
          {caseRecord.source_provider !== 'indiankanoon' && (
            <div className="sixty">
              <div className="t">{ui.quickCase}</div>
              <h2>{ui.caseIn60}</h2>
              <p className="intro">{translated.sum}</p>
            </div>
          )}

          {/* 01 Dispute */}
          <div className="qs">
            <span className="n">{ui.disputeNum}</span>
            <h3>{ui.whatHappened}</h3>
            <p>{translated.w}</p>
          </div>

          {/* 02 Decision */}
          <div className="qs key">
            <span className="n">{ui.decisionNum}</span>
            <h3>{ui.whatCourtDecided}</h3>
            <p>{translated.r}</p>
          </div>

          {/* 03 Impact */}
          <div className="qs">
            <span className="n">{ui.impactNum}</span>
            <h3>{ui.whyMatters}</h3>
            <p>{translated.i}</p>
          </div>

          {/* Optional Second Image */}
          {caseRecord.img2 && (
            <figure className="fig">
              <div className="cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={caseRecord.img2} alt={caseRecord.cap || caseRecord.t} loading="lazy" />
              </div>
              {caseRecord.cap && <figcaption>{caseRecord.cap}</figcaption>}
            </figure>
          )}

          {/* Chronological Evolution / What Changed Since */}
          {caseRecord.timeline && caseRecord.timeline.length > 0 && (
            <WhatChangedSince timeline={caseRecord.timeline} />
          )}

          {/* At a Glance Table */}
          <div className="blk">
            <h2>{ui.atAGlance}</h2>
            <dl className="gl">
              <dt>{ui.court}</dt>
              <dd>{courtLabel}</dd>
              <dt>{ui.judgmentDate}</dt>
              <dd>{caseRecord.d || String(caseRecord.y)}</dd>
              {translated.b && (
                <>
                  <dt>{ui.bench}</dt>
                  <dd>{translated.b}</dd>
                </>
              )}
              {caseRecord.n && (
                <>
                  <dt>{ui.citation}</dt>
                  <dd>{caseRecord.n}</dd>
                </>
              )}
              {translated.l && (
                <>
                  <dt>{ui.keyLaw}</dt>
                  <dd>{translated.l}</dd>
                </>
              )}
              <dt>{ui.topic}</dt>
              <dd>{translateCategory(caseRecord.c, lang)}</dd>
              <dt>{ui.reviewedBy}</dt>
              <dd>{caseRecord.reviewed_by || 'Take by Pleadings Legal Team'}</dd>
            </dl>
          </div>

          {/* What This Means For You (Fixed 4-Part Format: Facts, Question, Decision, What it means in daily life) */}
          <WhatThisMeansBox
            caseRecord={{ ...caseRecord, t: translated.t }}
            breakdown={translated.breakdown}
          />

          {/* Deeper Dive Sections */}
          {translated.x && translated.x.length > 0 && (
            <div className="blk">
              <h2>{ui.deeperDive}</h2>
              <div className="deep">
                {translated.x.map(([heading, text], idx) => (
                  <div key={idx}>
                    <h3>{heading}</h3>
                    <p>{text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Read Original Judgment Box */}
          <div className="src" style={{ position: 'relative' }}>
            <h2>{ui.readOriginalTitle}</h2>
            <p>{ui.readOriginalBody}</p>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <a className="btn" href={judgmentUrl} target="_blank" rel="noopener noreferrer">
                {ui.openOriginalBtn}
              </a>
              {caseRecord.source_provider === 'indiankanoon' && (
                <IndianKanoonBadge cornerSmall />
              )}
            </div>
          </div>

          {/* Editorial Feedback & CTA Bar */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
              padding: '20px',
              background: 'var(--card)',
              border: '1px solid var(--line)',
              borderRadius: '8px',
              margin: '0 0 24px 0',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--acc)', marginBottom: '4px' }}>
                {ui.verifiedByTeam}
              </div>
              <p style={{ margin: 0, fontSize: '14px', color: '#2E3847' }}>
                {ui.spotDiscrepancy}
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
              <ReportErrorButton caseSlug={caseRecord.s} caseTitle={caseRecord.t} />
              <Link className="btn" href="/contribute" style={{ height: '38px', padding: '0 16px', fontSize: '13.5px' }}>
                {ui.contributeCase}
              </Link>
            </div>
          </div>
        </article>

        {/* Sidebar: Related Cases */}
        <aside>
          <div className="sh" style={{ marginTop: '6px' }}>
            <h2>{ui.relatedCases}</h2>
          </div>
          <div className="list">
            {relatedCases.map((item) => (
              <CaseCard key={item.s} caseRecord={item} />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
