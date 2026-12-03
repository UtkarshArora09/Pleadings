import React from 'react';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { caseStore } from '../../../lib/caseStore.ts';
import { estimateReadTime } from '../../../lib/readTime.ts';
import { buildCaseShareCopy } from '../../../lib/shareCard.ts';
import { buildWhatThisMeans } from '../../../lib/whatThisMeans.ts';
import CaseArticleClient from '../../../components/CaseArticleClient.tsx';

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
  const breakdown = buildWhatThisMeans(c);
  const shareCopy = buildCaseShareCopy(c, readTime, breakdown.dailyLife);
  const baseKeywords = c.k ? c.k.split(',').map((s) => s.trim()).filter(Boolean) : [];
  const seoKeywords = Array.from(
    new Set([
      ...baseKeywords,
      `${c.t} explained in simple words`,
      `${c.c} landmark case India`,
      'Indian court judgment summary',
    ])
  );

  return {
    title: shareCopy.seoTitle,
    description: shareCopy.ogDescription,
    keywords: seoKeywords,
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
          alt: `${c.t} — Case Explained | Pleadings`,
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
  const breakdown = buildWhatThisMeans(c);
  const shareCopy = buildCaseShareCopy(c, readTime, breakdown.dailyLife);
  const baseUrl = await resolveBaseUrl();
  const canonicalUrl = `${baseUrl}/case/${encodeURIComponent(c.s)}`;

  const rawSrc = (c.src || '').trim();
  const judgmentUrl = rawSrc
    ? /^https?:\/\//i.test(rawSrc)
      ? rawSrc
      : `https://${rawSrc}`
    : `https://indiankanoon.org/search/?formInput=${encodeURIComponent(`"${c.t}"`)}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: shareCopy.seoTitle,
    alternativeHeadline: c.t,
    description: shareCopy.ogDescription,
    about: breakdown.question,
    articleSection: c.c,
    datePublished: c.created_at || `${c.y}-01-01`,
    dateModified: c.updated_at || c.created_at || `${c.y}-01-01`,
    url: canonicalUrl,
    image: `${baseUrl}/case/${encodeURIComponent(c.s)}/opengraph-image`,
    author: {
      '@type': 'Organization',
      name: 'Pleadings Legal Team',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Pleadings',
      url: baseUrl,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <CaseArticleClient
        caseRecord={c}
        relatedCases={rel}
        judgmentUrl={judgmentUrl}
        readTime={readTime}
      />
    </>
  );
}
