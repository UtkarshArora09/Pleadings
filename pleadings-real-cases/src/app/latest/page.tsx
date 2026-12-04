import type { Metadata } from 'next';
import React from 'react';
import { caseStore } from '../../lib/caseStore.ts';
import { buildLatest24hInitialState } from '../../lib/latest24h.ts';
import LatestClient from './LatestClient.tsx';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Latest Cases (Last 24 Hours) — Take by Pleadings',
  description:
    'Freshly uploaded Indian court judgments from the last 24 hours on Take by Pleadings, explained in simple plain language.',
  alternates: {
    canonical: 'https://www.pleadings.in/latest',
  },
};

export default async function LatestPage() {
  const cases = await caseStore.getPublishedCases();
  const { initialCases, initialNowMs } = buildLatest24hInitialState(cases);

  return <LatestClient cases={initialCases} initialNowMs={initialNowMs} />;
}
