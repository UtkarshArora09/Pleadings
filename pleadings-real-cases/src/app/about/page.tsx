import React from 'react';
import Link from 'next/link';

export const metadata = {
  title: 'About Pleadings — Editorial Mandate & Zero Hallucination',
  description: 'Our mission to translate Indian landmark judgments into humanized, accurate stories with verifiable proof.',
};

export default function AboutPage() {
  return (
    <div className="wrap pg">
      <div className="kick">Our Editorial Mandate</div>
      <h1>About Pleadings</h1>
      <p className="lead">
        Indian law is profound, but it is locked behind hundreds of pages of complex, Latin-heavy legal prose. Pleadings translates landmark Supreme Court judgments into clean, humanized English stories that any citizen can understand.
      </p>

      <div className="space-y-12 my-12">
        <section className="bg-[var(--soft)] p-8 md:p-12 rounded-3xl border border-[var(--line)]">
          <div className="kick text-[var(--acc)]">The Core Principle</div>
          <h2 className="text-2xl md:text-3xl font-normal text-[var(--ink)] mb-4">
            Zero Hallucination. Verifiable Truth.
          </h2>
          <p className="text-base md:text-lg text-[var(--ink)] leading-relaxed mb-6">
            In legal publishing, getting a holding slightly wrong can mislead an entire audience. That is why Pleadings enforces a strict zero-hallucination verification pipeline on every case ingested.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[var(--line)]">
            <div>
              <h4 className="font-semibold text-base mb-2">1. Verbatim Quote Evidence</h4>
              <p className="text-sm text-[var(--mute)] leading-relaxed">
                Every factual claim and holding must correspond to a verified, word-for-word quote extracted directly from the official Supreme Court PDF judgment.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-base mb-2">2. Strict Numerical Verification</h4>
              <p className="text-sm text-[var(--mute)] leading-relaxed">
                Dates, compensation amounts, section numbers, and year references are cross-matched with the primary source. Numbers cannot be invented.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-base mb-2">3. Humanized, Simple English</h4>
              <p className="text-sm text-[var(--mute)] leading-relaxed">
                Complex legalese is broken down into simple, accessible sentences without losing the precise nuance of the court&apos;s ratio decidendi.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-base mb-2">4. Reviewing Advocate Accountability</h4>
              <p className="text-sm text-[var(--mute)] leading-relaxed">
                No draft case can be published to the live catalog without an advocate review check and verified Bar Council enrolment reference.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl font-normal text-[var(--ink)]">How Every Story is Structured</h2>
          <div className="space-y-4">
            <div className="p-6 bg-white rounded-2xl border border-[var(--line)] shadow-sm">
              <span className="text-xs font-mono uppercase text-[var(--acc)] font-semibold block mb-1">Layer 1</span>
              <h3 className="text-lg font-medium text-[var(--ink)] mb-1">The 60-Second Verdict</h3>
              <p className="text-sm text-[var(--mute)] leading-relaxed">
                A punchy 2-to-3 sentence overview that answers: what was the conflict, who won, and what is the rule of law?
              </p>
            </div>

            <div className="p-6 bg-white rounded-2xl border border-[var(--line)] shadow-sm">
              <span className="text-xs font-mono uppercase text-[var(--acc)] font-semibold block mb-1">Layer 2</span>
              <h3 className="text-lg font-medium text-[var(--ink)] mb-1">The 3-Act Narrative</h3>
              <p className="text-sm text-[var(--mute)] leading-relaxed">
                01 The Dispute (the real-life human facts), 02 The Decision (how the court reasoned through the law), and 03 The Impact (why this changes Indian law for everyday citizens).
              </p>
            </div>

            <div className="p-6 bg-white rounded-2xl border border-[var(--line)] shadow-sm">
              <span className="text-xs font-mono uppercase text-[var(--acc)] font-semibold block mb-1">Layer 3</span>
              <h3 className="text-lg font-medium text-[var(--ink)] mb-1">Dossier & Official Source</h3>
              <p className="text-sm text-[var(--mute)] leading-relaxed">
                Complete bench composition, citations (SCC, AIR), constitutional articles, and direct links to unedited registry judgments.
              </p>
            </div>
          </div>
        </section>

        <section className="p-8 bg-[var(--soft)] rounded-3xl border border-[var(--line)] flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="text-xl font-normal mb-1">Ready to explore?</h3>
            <p className="text-sm text-[var(--mute)]">
              Browse our curated library of landmark Supreme Court rulings.
            </p>
          </div>
          <Link href="/explore" className="btn whitespace-nowrap">
            Explore the library →
          </Link>
        </section>
      </div>
    </div>
  );
}
