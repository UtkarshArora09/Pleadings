import React from 'react';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { caseStore } from '../../../lib/caseStore.ts';
import CategoryArt from '../../../components/CategoryArt.tsx';
import CaseCard from '../../../components/CaseCard.tsx';
import { estimateReadTime } from '../../../lib/readTime.ts';
import { buildCaseShareCopy } from '../../../lib/shareCard.ts';
import CaseReaderClient from './CaseReaderClient.tsx';
import { WhatChangedSince } from '../../../components/WhatChangedSince.tsx';
import { ReportErrorButton } from '../../../components/ReportErrorButton.tsx';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface CasePageProps {
  params: Promise<{ slug: string }>;
}

async function resolveBaseUrl(): Promise<string> {
  const configured = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    process.env.URL ||
    ''
  ).trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }

  try {
    const hdrs = await headers();
    const host = (hdrs.get('x-forwarded-host') || hdrs.get('host') || '').trim();
    if (host) {
      const proto =
        (hdrs.get('x-forwarded-proto') || '').split(',')[0].trim() ||
        (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
      return `${proto}://${host}`;
    }
  } catch {}

  return 'https://pleadings.in';
}

export async function generateMetadata({ params }: CasePageProps) {
  const { slug } = await params;
  const c = await caseStore.getCaseBySlug(slug);
  if (!c) {
    return {
      title: 'Case Not Found — Pleadings',
      robots: { index: false, follow: false },
    };
  }

  const baseUrl = await resolveBaseUrl();
  const encodedSlug = encodeURIComponent(c.s);
  const canonicalUrl = `${baseUrl}/case/${encodedSlug}`;
  const ogImageUrl = `${baseUrl}/case/${encodedSlug}/opengraph-image`;
  const readTime = estimateReadTime(c);
  const shareCopy = buildCaseShareCopy(c, readTime);

  return {
    title: shareCopy.title,
    description: shareCopy.ogDescription,
    keywords: c.k ? c.k.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'article',
      url: canonicalUrl,
      title: shareCopy.ogTitle,
      description: shareCopy.ogDescription,
      siteName: 'Pleadings',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          type: 'image/png',
          alt: `${c.t} — Pleadings`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: shareCopy.ogTitle,
      description: shareCopy.ogDescription,
      images: [ogImageUrl],
    },
  };
}

export default async function CasePage({ params }: CasePageProps) {
  const { slug } = await params;
  const c = await caseStore.getCaseBySlug(slug);

  if (!c) {
    notFound();
  }

  const allCases = await caseStore.getPublishedCases();
  const rel = allCases
    .filter((x) => x.s !== c.s)
    .map((x) => ({
      item: x,
      score: (x.c === c.c ? 2 : 0) + (x.y === c.y ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((o) => o.item);

  const readTime = estimateReadTime(c);
  const rawSrc = (c.src || '').trim();
  const judgmentUrl = rawSrc
    ? /^https?:\/\//i.test(rawSrc)
      ? rawSrc
      : `https://${rawSrc}`
    : `https://indiankanoon.org/search/?formInput=${encodeURIComponent(`"${c.t}"`)}`;

  return (
    <div className="wrap">
      <div className="cols">
        <article className="cs">
          {/* Header Action Bar */}
          <CaseReaderClient caseRecord={c} />

          <div className="cat">{c.c}</div>
          <h1>{c.t}</h1>
          <p className="by">
            Supreme Court of India · {c.d || c.y} · {readTime} min read
          </p>
          {c.n && <p className="by" style={{ marginTop: '2px' }}>{c.n}</p>}
          {c.o && <span className="verdict">{c.o}</span>}

          {/* Cover Art / Image */}
          <div className="cover">
            {c.img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.img} alt="" loading="lazy" />
            ) : (
              <CategoryArt category={c.c} year={c.y} />
            )}
          </div>

          {/* 60 Seconds Summary */}
          <div className="sixty">
            <div className="t">Quick case</div>
            <h2>The case in 60 seconds</h2>
            <p className="intro">{c.sum}</p>
          </div>

          {/* 01 Dispute */}
          <div className="qs">
            <span className="n">01 · The dispute</span>
            <h3>What happened?</h3>
            <p>{c.w}</p>
          </div>

          {/* 02 Decision */}
          <div className="qs key">
            <span className="n">02 · The decision</span>
            <h3>What did the court decide?</h3>
            <p>{c.r}</p>
          </div>

          {/* 03 Impact */}
          <div className="qs">
            <span className="n">03 · The impact</span>
            <h3>Why does it matter?</h3>
            <p>{c.i}</p>
          </div>

          {/* Optional Second Image */}
          {c.img2 && (
            <figure className="fig">
              <div className="cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.img2} alt="" loading="lazy" />
              </div>
              {c.cap && <figcaption>{c.cap}</figcaption>}
            </figure>
          )}

          {/* Chronological Evolution / What Changed Since */}
          {c.timeline && c.timeline.length > 0 && (
            <WhatChangedSince timeline={c.timeline} />
          )}

          {/* At a Glance Table */}
          <div className="blk">
            <h2>At a glance</h2>
            <dl className="gl">
              <dt>Court</dt>
              <dd>Supreme Court of India</dd>
              <dt>Judgment date</dt>
              <dd>{c.d || String(c.y)}</dd>
              {c.b && (
                <>
                  <dt>Bench</dt>
                  <dd>{c.b}</dd>
                </>
              )}
              {c.n && (
                <>
                  <dt>Citation</dt>
                  <dd>{c.n}</dd>
                </>
              )}
              {c.l && (
                <>
                  <dt>Key law</dt>
                  <dd>{c.l}</dd>
                </>
              )}
              <dt>Topic</dt>
              <dd>{c.c}</dd>
              <dt>Reviewed by</dt>
              <dd>Pleadings Legal Team</dd>
            </dl>
          </div>

          {/* Deeper Dive Sections */}
          {c.x && c.x.length > 0 && (
            <div className="blk">
              <h2>Deeper dive</h2>
              <div className="deep">
                {c.x.map(([heading, text], idx) => (
                  <div key={idx}>
                    <h3>{heading}</h3>
                    <p>{text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Read Original Judgment Box */}
          <div className="src">
            <h2>Read the original judgment</h2>
            <p>
              Official text from court archives, with every argument, precedent and concurring opinion.
            </p>
            <a className="btn" href={judgmentUrl} target="_blank" rel="noopener noreferrer">
              Open official judgment ↗
            </a>
          </div>

          {/* Editorial Feedback & CTA Bar */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
              padding: '20px',
              background: 'var(--soft)',
              border: '1px solid var(--line)',
              borderRadius: '4px',
              margin: '0 0 24px 0',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--mute)', marginBottom: '4px' }}>
                Verified by Pleadings Legal Team
              </div>
              <p style={{ margin: 0, fontSize: '14px', color: '#33332f' }}>
                Spot a discrepancy or want to submit a landmark judgment?
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
              <ReportErrorButton caseSlug={c.s} caseTitle={c.t} />
              <Link className="btn" href="/contribute" style={{ height: '38px', padding: '0 16px', fontSize: '13.5px' }}>
                Contribute a Case →
              </Link>
            </div>
          </div>
        </article>

        {/* Sidebar: Related Cases */}
        <aside>
          <div className="sh" style={{ marginTop: '6px' }}>
            <h2>Related cases</h2>
          </div>
          <div className="list">
            {rel.map((item) => (
              <CaseCard key={item.s} caseRecord={item} />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
