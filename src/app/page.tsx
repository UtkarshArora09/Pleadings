import React from 'react';
import { caseStore } from '../lib/caseStore.ts';
import FeaturedCaseCarousel from '../components/FeaturedCaseCarousel.tsx';
import SituationsSection from '../components/SituationsSection.tsx';
import HomeSampleSection from '../components/HomeSampleSection.tsx';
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

      {/* Explore by Situation (Moved higher up + expanded everyday rights topics) */}
      <SituationsSection />

      {/* Auto-rotating Smooth Featured Case */}
      <FeaturedCaseCarousel cases={cases} />

      {/* Sample of "What this means for you" Fixed 4-Part Format */}
      <HomeSampleSection cases={cases} />

      {/* Latest Cases, Categories & About Pleadings */}
      <HomeLowerSections latest={latest} />
    </div>
  );
}
