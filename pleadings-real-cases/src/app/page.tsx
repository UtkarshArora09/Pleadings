import React from 'react';
import { caseStore } from '../lib/caseStore.ts';
import FeaturedCaseCarousel from '../components/FeaturedCaseCarousel.tsx';
import LatestCasesSection from '../components/LatestCasesSection.tsx';
import SituationsSection from '../components/SituationsSection.tsx';
import HomeLowerSections from '../components/HomeLowerSections.tsx';
import HomeClient from './HomeClient.tsx';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function HomePage() {
  const cases = await caseStore.getPublishedCases();
  const latest = [...cases].sort((a, b) => (b.y || 0) - (a.y || 0)).slice(0, 6);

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
