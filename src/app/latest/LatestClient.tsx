'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../../lib/types.ts';
import { filterLatest24hCases, formatTimeRemaining24h } from '../../lib/latest24h.ts';
import { useLanguage } from '../../components/LanguageContext';
import { UI_COPY } from '../../lib/hindiDictionary';
import CaseCard from '../../components/CaseCard.tsx';
import KickerRosette from '../../components/KickerRosette.tsx';

interface LatestClientProps {
  cases: CaseRecord[];
  initialNowMs: number;
}

export default function LatestClient({ cases, initialNowMs }: LatestClientProps) {
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];
  const [nowMs, setNowMs] = useState<number>(initialNowMs);

  useEffect(() => {
    Promise.resolve().then(() => setNowMs(Date.now()));
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => clearInterval(interval);
  }, []);

  const activeLatest = useMemo(() => filterLatest24hCases(cases, nowMs), [cases, nowMs]);

  return (
    <div className="wrap pg">
      <div className="kick">
        <KickerRosette />
        <span>{ui.latest24Kick}</span>
        <KickerRosette />
      </div>
      <h1>{ui.latest24Title}</h1>
      <p className="lead">{ui.latest24Lead}</p>

      <div className="rc" style={{ marginBottom: '12px' }}>
        <span>
          {activeLatest.length}{' '}
          {lang === 'hi'
            ? activeLatest.length === 1
              ? 'नया मामला'
              : 'नए मामले'
            : activeLatest.length === 1
            ? 'case'
            : 'cases'}
        </span>
        <span>{lang === 'hi' ? 'चयनित व 24 घंटे' : 'Curated & 24h'}</span>
      </div>

      {activeLatest.length > 0 ? (
        <div className="list">
          {activeLatest.map((c) => {
            const expiryText = formatTimeRemaining24h(c, nowMs, lang);
            const badgeText =
              expiryText ||
              (c.latest_mode === 'pinned'
                ? lang === 'hi'
                  ? 'नवीनतम में चयनित'
                  : 'Curated in Latest'
                : null);
            return (
              <div key={c.s}>
                {badgeText && (
                  <div
                    style={{
                      display: 'inline-block',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      color: 'var(--acc)',
                      background: 'var(--soft)',
                      border: '1px solid var(--line)',
                      borderRadius: '999px',
                      padding: '2px 10px',
                      marginBottom: '-6px',
                      marginTop: '12px',
                    }}
                  >
                    {badgeText}
                  </div>
                )}
                <CaseCard caseRecord={c} />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          <h3>{ui.latest24EmptyTitle}</h3>
          <p>{ui.latest24EmptyBody}</p>
          <Link className="btn" href="/explore">
            {ui.exploreCases}
          </Link>
        </div>
      )}
    </div>
  );
}
