import React from 'react';
import Link from 'next/link';
import { caseStore } from '../lib/caseStore';
import CaseCard from '../components/CaseCard';
import { estimateReadTime } from '../lib/readTime';
import { CATEGORIES } from '../lib/types';
import HomeClient from './HomeClient';

export const revalidate = 60;

const SITUATIONS = [
  { question: 'What happens if an FIR is filed against me?', query: 'fir arrest' },
  { question: 'Can a divorced wife claim maintenance?', query: 'maintenance' },
  { question: 'Can a daughter claim ancestral property?', query: 'daughter' },
  { question: 'Is my privacy a fundamental right?', query: 'privacy' },
  { question: 'Can I take a doctor to a consumer forum?', query: 'doctor' },
];

export default async function HomePage() {
  const cases = await caseStore.getPublishedCases();
  const featured = cases[0] || null;
  const latest = [...cases].sort((a, b) => (b.y || 0) - (a.y || 0)).slice(0, 6);

  return (
    <div className="wrap">
      {/* Client-side search and hero trigger */}
      <HomeClient cases={cases} />

      {/* Featured Case Banner */}
      {featured && (
        <Link href={`/case/${featured.s}`} className="feat group relative">
          <span className="yr" aria-hidden="true">
            {featured.y}
          </span>
          <div className="kick">Featured Case</div>
          <h2>{featured.t}</h2>
          <p>{featured.sum}</p>
          <div className="meta">
            Supreme Court of India · {featured.y} · {featured.c} · {estimateReadTime(featured)} min read
          </div>
          <span className="rd">Read the case →</span>
        </Link>
      )}

      {/* Latest Case Stories */}
      <section className="s">
        <div className="sh">
          <h2>Latest Case Stories</h2>
          <Link href="/explore">All cases →</Link>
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
          <h2>Explore by Category</h2>
        </div>
        <div className="chips" role="group" aria-label="Categories">
          {CATEGORIES.map((cat: string) => (
            <Link key={cat} href={`/explore?category=${encodeURIComponent(cat)}`} className="chip">
              {cat}
            </Link>
          ))}
        </div>
      </section>

      {/* Explore by Situation */}
      <section className="s">
        <div className="sh">
          <h2>Explore by Real-Life Situation</h2>
        </div>
        <div className="sit-grid">
          {SITUATIONS.map((sit) => (
            <Link
              key={sit.query}
              href={`/explore?q=${encodeURIComponent(sit.query)}`}
              className="sit-card"
            >
              <div className="kick">Common Legal Question</div>
              <h3>{sit.question}</h3>
              <div className="meta">Find landmark judgments →</div>
            </Link>
          ))}
        </div>
      </section>

      {/* Mission & Verification Guarantee */}
      <section className="s mb-16">
        <div className="bg-[var(--soft)] p-8 md:p-12 rounded-3xl border border-[var(--line)]">
          <div className="kick">Zero Hallucination Guarantee</div>
          <h2 className="text-2xl md:text-3xl font-normal text-[var(--ink)] mb-4">
            Law explained in plain English, with zero AI interference.
          </h2>
          <p className="text-[var(--mute)] max-w-2xl text-base md:text-lg mb-6 leading-relaxed">
            Every judgment summary on Pleadings is strictly verified against verbatim quotes from the official judgment. We never allow AI to invent facts, dates, or legal holdings.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/about" className="btn ghost">
              Read Our Verification Standard
            </Link>
            <Link href="/admin" className="btn">
              Editor Studio & OCR
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
