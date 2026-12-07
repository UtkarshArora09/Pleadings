import React from 'react';
import { caseStore } from '../lib/caseStore.ts';
import FeaturedCaseCarousel from '../components/FeaturedCaseCarousel.tsx';
import LatestCasesSection from '../components/LatestCasesSection.tsx';
import SituationsSection from '../components/SituationsSection.tsx';
import HomeLowerSections from '../components/HomeLowerSections.tsx';
import HomeClient from './HomeClient.tsx';
import { selectHomepageLatestCases } from '../lib/latest24h.ts';

export const revalidate = 60;

export default async function HomePage() {
  const cases = await caseStore.getPublishedSummaries();
  const latest = selectHomepageLatestCases(cases);

  return (
    <div className="wrap">
      {/* Hero with Search Button & Modal */}
      <HomeClient cases={cases} />

      {/* Auto-rotating Smooth Featured Case */}
      <FeaturedCaseCarousel cases={cases} />

      {/* Latest Case Stories (above Explore by situation) */}
      <LatestCasesSection latest={latest} />

      {/* Explore by Situation & Explore by Category Grids */}
      <SituationsSection />

      {/* Common Legal Questions & About Pleadings */}
      <HomeLowerSections />
    </div>
  );
}
