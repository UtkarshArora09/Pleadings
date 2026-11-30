import React, { Suspense } from 'react';
import { caseStore } from '../../lib/caseStore';
import ExploreClient from './ExploreClient';

export const revalidate = 60;

export default async function ExplorePage() {
  const cases = await caseStore.getPublishedCases();

  return (
    <div className="wrap pg">
      <div className="kick">The Library</div>
      <h1>Explore Cases</h1>
      <p className="lead">
        Search Indian landmark judgments across constitutional, criminal, civil, family, consumer, and corporate law.
      </p>

      <Suspense fallback={<div className="p-12 text-center text-[var(--mute)]">Loading catalog…</div>}>
        <ExploreClient cases={cases} />
      </Suspense>
    </div>
  );
}
