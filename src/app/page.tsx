import React from 'react';
import Link from 'next/link';
import { caseStore } from '../lib/caseStore.ts';
import CaseCard from '../components/CaseCard.tsx';
import FeaturedCaseCarousel from '../components/FeaturedCaseCarousel.tsx';
import { CATEGORIES } from '../lib/types.ts';
import HomeClient from './HomeClient.tsx';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const SIT = [
  ['What happens if an FIR is filed against me?', 'fir arrest'],
  ['Can a divorced wife claim maintenance?', 'maintenance'],
  ['Can a daughter claim ancestral property?', 'daughter'],
  ['Is my privacy a fundamental right?', 'privacy'],
  ['Can I take a doctor to a consumer forum?', 'doctor'],
];

export default async function HomePage() {
  const cases = await caseStore.getPublishedCases();
  const latest = [...cases].sort((a, b) => (b.y || 0) - (a.y || 0)).slice(0, 6);

  return (
    <div className="wrap">
      {/* Hero with Search Button & Modal */}
      <HomeClient cases={cases} />

      {/* Auto-rotating Smooth Featured Case */}
      <FeaturedCaseCarousel cases={cases} />

      {/* Latest Case Stories */}
      <section className="s">
        <div className="sh">
          <h2>Latest case stories</h2>
          <Link href="/explore">All cases</Link>
        </div>
        <div className="list g">
          {latest.map((c) => (
            <CaseCard key={c.s} caseRecord={c} />
          ))}
        </div>
      </section>

      {/* Explore by Category */}
      <section className="s">
        <div className="sh">
          <h2>Explore by category</h2>
        </div>
        <div className="chips" role="group" aria-label="Categories">
          {CATEGORIES.map((cat: string) => (
            <Link key={cat} className="chip" href={`/explore?cat=${encodeURIComponent(cat)}`}>
              {cat}
            </Link>
          ))}
        </div>
      </section>

      {/* Explore by Situation */}
      <section className="s">
        <div className="sh">
          <h2>Explore by situation</h2>
        </div>
        <div>
          {SIT.map(([question, query]) => (
            <Link key={query} className="q" href={`/explore?q=${encodeURIComponent(query)}`}>
              <span>{question}</span>
              <span>›</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Call to Action & About Section */}
      <div className="about-s">
        <h2>Understand your rights through real cases.</h2>
        <p>
          Pleadings turns complex court judgments into plain, natural English stories that any citizen can read and verify. Have a landmark judgment we should cover?
        </p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Link className="btn" href="/contribute">
            Contribute a Landmark Case →
          </Link>
          <Link className="btn ghost" href="/about">
            About Pleadings
          </Link>
        </div>
      </div>
    </div>
  );
}
