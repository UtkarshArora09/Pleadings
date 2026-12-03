'use client';

import { useState, useEffect, useMemo } from 'react';
import type { CaseRecord } from './types';
import type { SiteLang } from '../components/LanguageContext';
import { buildWhatThisMeans, type WhatThisMeansBreakdown } from './whatThisMeans';

export interface TranslatedCaseView {
  t: string;
  o: string;
  l: string;
  b: string;
  sum: string;
  w: string;
  r: string;
  i: string;
  x?: [string, string][];
  breakdown: WhatThisMeansBreakdown;
  isTranslating: boolean;
}

const memoryCache = new Map<string, Record<string, string>>();

export function useTranslatedCase(caseRecord: CaseRecord, lang: SiteLang): TranslatedCaseView {
  const baseBreakdown = useMemo(() => buildWhatThisMeans(caseRecord), [caseRecord]);
  const [cacheVersion, setCacheVersion] = useState(0);
  const [fetchingSlug, setFetchingSlug] = useState<string | null>(null);

  useEffect(() => {
    if (lang !== 'hi') return;

    if (memoryCache.has(caseRecord.s)) return;

    try {
      const stored = sessionStorage.getItem(`pl_hi_${caseRecord.s}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === 'object') {
          memoryCache.set(caseRecord.s, parsed);
          Promise.resolve().then(() => setCacheVersion((v) => v + 1));
          return;
        }
      }
    } catch {}

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setFetchingSlug(caseRecord.s);
    });

    const fields: Record<string, string> = {
      t: caseRecord.t || '',
      o: caseRecord.o || '',
      l: caseRecord.l || '',
      b: caseRecord.b || '',
      sum: caseRecord.sum || '',
      w: caseRecord.w || '',
      r: caseRecord.r || '',
      i: caseRecord.i || '',
      facts: baseBreakdown.facts,
      question: baseBreakdown.question,
      decision: baseBreakdown.decision,
      dailyLife: baseBreakdown.dailyLife,
    };

    (caseRecord.x || []).slice(0, 4).forEach(([heading, body], idx) => {
      fields[`xh_${idx}`] = heading;
      fields[`xb_${idx}`] = body;
    });

    fetch('/api/translate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fields }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (data?.success && data?.translated) {
          memoryCache.set(caseRecord.s, data.translated);
          try {
            sessionStorage.setItem(`pl_hi_${caseRecord.s}`, JSON.stringify(data.translated));
          } catch {}
          setCacheVersion((v) => v + 1);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setFetchingSlug(null);
      });

    return () => {
      cancelled = true;
    };
  }, [lang, caseRecord, baseBreakdown]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const hiMap = useMemo(() => memoryCache.get(caseRecord.s) || null, [caseRecord.s, cacheVersion]);

  if (lang === 'en' || !hiMap) {
    return {
      t: caseRecord.t,
      o: caseRecord.o,
      l: caseRecord.l,
      b: caseRecord.b,
      sum: caseRecord.sum,
      w: caseRecord.w,
      r: caseRecord.r,
      i: caseRecord.i,
      x: caseRecord.x,
      breakdown: baseBreakdown,
      isTranslating: lang === 'hi' && fetchingSlug === caseRecord.s,
    };
  }

  const translatedDeep: [string, string][] | undefined = caseRecord.x
    ? caseRecord.x.map(([h, b], idx) => [hiMap[`xh_${idx}`] || h, hiMap[`xb_${idx}`] || b])
    : undefined;

  return {
    t: hiMap.t || caseRecord.t,
    o: hiMap.o || caseRecord.o,
    l: hiMap.l || caseRecord.l,
    b: hiMap.b || caseRecord.b,
    sum: hiMap.sum || caseRecord.sum,
    w: hiMap.w || caseRecord.w,
    r: hiMap.r || caseRecord.r,
    i: hiMap.i || caseRecord.i,
    x: translatedDeep,
    breakdown: {
      facts: hiMap.facts || baseBreakdown.facts,
      question: hiMap.question || baseBreakdown.question,
      decision: hiMap.decision || baseBreakdown.decision,
      dailyLife: hiMap.dailyLife || baseBreakdown.dailyLife,
    },
    isTranslating: false,
  };
}
