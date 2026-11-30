import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { caseStore } from '../../../lib/caseStore';
import CategoryArt from '../../../components/CategoryArt';
import CaseCard from '../../../components/CaseCard';
import { estimateReadTime } from '../../../lib/readTime';
import CaseReaderClient from './CaseReaderClient';

interface CasePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CasePageProps) {
  const { slug } = await params;
  const c = await caseStore.getCaseBySlug(slug);
  if (!c) return { title: 'Case Not Found — Pleadings' };
  return {
    title: `${c.t} — Pleadings`,
    description: c.catalog_blurb || c.sum,
  };
}

export default async function CasePage({ params }: CasePageProps) {
  const { slug } = await params;
  const c = await caseStore.getCaseBySlug(slug);

  if (!c) {
    notFound();
  }

  const allCases = await caseStore.getPublishedCases();
  const related = allCases
    .filter((x) => x.s !== c.s)
    .map((x) => ({
      item: x,
      score: (x.c === c.c ? 2 : 0) + (x.y === c.y ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((o) => o.item);

  const readTime = estimateReadTime(c);
  const judgmentUrl = c.src || `https://indiankanoon.org/search/?formInput=${encodeURIComponent(`"${c.t}"`)}`;

  return (
    <div className="wrap">
      <div className="cols">
        <article className="cs">
          {/* Header Action Bar (Back, Bookmark, Share) */}
          <CaseReaderClient caseRecord={c} />

          <div className="cat">{c.c}</div>
          <h1 className="text-3xl md:text-5xl font-normal leading-tight mb-3 text-[var(--ink)]">
            {c.t}
          </h1>

          <p className="by">
            Supreme Court of India · {c.d || c.y} · {readTime} min read
          </p>
          {c.n && <p className="by text-xs text-[var(--mute)] mt-1 font-mono">{c.n}</p>}

          {c.o && <div className="verdict mt-3">{c.o}</div>}

          {/* Cover Art / Image */}
          <div className="cover mt-6 overflow-hidden rounded-2xl border border-[var(--line)]">
            {c.img ? (
              <Image
                src={c.img}
                alt={c.t}
                width={800}
                height={450}
                className="w-full h-auto object-cover"
                unoptimized
              />
            ) : (
              <div className="aspect-[16/9] w-full">
                <CategoryArt category={c.c} year={c.y} />
              </div>
            )}
          </div>

          {/* 60 Seconds Summary */}
          <div className="sixty my-8">
            <div className="t">Quick Case</div>
            <h2>The Case in 60 Seconds</h2>
            <p className="intro">{c.sum}</p>
          </div>

          {/* Section 1: Dispute */}
          <div className="qs">
            <span className="n">01 · The Dispute</span>
            <h3>What happened?</h3>
            <p className="whitespace-pre-line leading-relaxed text-base md:text-lg">{c.w}</p>
          </div>

          {/* Section 2: Decision */}
          <div className="qs key">
            <span className="n">02 · The Decision</span>
            <h3>What did the court decide?</h3>
            <p className="whitespace-pre-line leading-relaxed text-base md:text-lg">{c.r}</p>
          </div>

          {/* Section 3: Impact */}
          <div className="qs">
            <span className="n">03 · The Impact</span>
            <h3>Why does it matter?</h3>
            <p className="whitespace-pre-line leading-relaxed text-base md:text-lg">{c.i}</p>
          </div>

          {/* Optional Deep Dive Sections */}
          {c.x && c.x.length > 0 && (
            <div className="my-10 space-y-6">
              <div className="kick">Deeper Analysis</div>
              {c.x.map(([title, content], idx) => (
                <div key={idx} className="bg-[var(--soft)] p-6 rounded-2xl border border-[var(--line)]">
                  <h4 className="font-semibold text-lg text-[var(--ink)] mb-2">{title}</h4>
                  <p className="text-[var(--ink)] leading-relaxed whitespace-pre-line">{content}</p>
                </div>
              ))}
            </div>
          )}

          {/* At a Glance Table */}
          <div className="my-10">
            <div className="kick mb-2">Case Dossier</div>
            <h3 className="text-xl font-normal mb-4">At a Glance</h3>
            <table className="tbl w-full border-collapse">
              <tbody>
                <tr>
                  <th>Court</th>
                  <td>Supreme Court of India</td>
                </tr>
                {c.d && (
                  <tr>
                    <th>Judgment Date</th>
                    <td>{c.d}</td>
                  </tr>
                )}
                {c.b && (
                  <tr>
                    <th>Bench</th>
                    <td>{c.b}</td>
                  </tr>
                )}
                {c.n && (
                  <tr>
                    <th>Citation</th>
                    <td className="font-mono text-sm">{c.n}</td>
                  </tr>
                )}
                {c.l && (
                  <tr>
                    <th>Provisions</th>
                    <td>{c.l}</td>
                  </tr>
                )}
                {c.k && (
                  <tr>
                    <th>Keywords</th>
                    <td>{c.k}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Source Link */}
          <div className="src-box p-6 bg-[var(--soft)] rounded-2xl border border-[var(--line)] my-8">
            <div className="kick">Official Judgment Source</div>
            <p className="text-sm text-[var(--mute)] mb-3">
              Read the full unedited official judgment text on Indian Kanoon / Supreme Court registry:
            </p>
            <a
              href={judgmentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--acc)] font-medium hover:underline break-all inline-flex items-center gap-1.5"
            >
              <span>{judgmentUrl}</span>
              <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" fill="none" strokeWidth="2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </a>
          </div>
        </article>

        {/* Sidebar: Related Cases */}
        <aside className="aside">
          <div className="sticky top-24 space-y-6">
            <div className="sh">
              <h3 className="text-lg font-medium">Related Cases</h3>
            </div>
            <div className="space-y-4">
              {related.map((rel) => (
                <CaseCard key={rel.s} caseRecord={rel} />
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
