import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import { caseStore } from '../../lib/caseStore.ts';
import ExploreClient from './ExploreClient.tsx';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Explore Indian Court Cases — Pleadings',
  description: 'Browse landmark Supreme Court and High Court judgments by legal area, court, year, or keyword.',
  alternates: {
    canonical: 'https://www.pleadings.in/explore',
  },
};

export default async function ExplorePage() {
  const cases = await caseStore.getPublishedCases();

  return (
    <Suspense fallback={<div className="wrap pg"><div className="empty"><h3>Loading library…</h3></div></div>}>
      <ExploreClient cases={cases} />
    </Suspense>
  );
}
