import React from 'react';
import { notFound } from 'next/navigation';
import { caseStore } from '../../../lib/caseStore.ts';
import { estimateReadTime } from '../../../lib/readTime.ts';
import { buildCaseShareCopy, buildSeoCaseDescription } from '../../../lib/shareCard.ts';
import { buildWhatThisMeans } from '../../../lib/whatThisMeans.ts';
import { getStaticSiteUrl } from '../../../lib/siteUrl.ts';
import { safeJsonLd, sanitizeHttpUrl } from '../../../lib/caseValidation.ts';
import CaseArticleClient from '../../../components/CaseArticleClient.tsx';

export const revalidate = 300;

interface CasePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CasePageProps) {
  const { slug } = await params;
  const c = await caseStore.getCaseBySlug(slug);
  if (!c || c.status !== 'published') {
    return {
      title: 'Case Not Found — Take by Pleadings',
      robots: { index: false, follow: false },
    };
  }

  const baseUrl = getStaticSiteUrl();
  const encodedSlug = encodeURIComponent(c.s);
  const canonicalUrl = `${baseUrl}/case/${encodedSlug}`;
  const ogImageUrl = `${baseUrl}/case/${encodedSlug}/opengraph-image`;
  const readTime = estimateReadTime(c);
  const breakdown = buildWhatThisMeans(c);
  const shareCopy = buildCaseShareCopy(c, readTime, breakdown.dailyLife);
  const seoDescription = buildSeoCaseDescription(c, breakdown.dailyLife);
  const baseKeywords = c.k ? c.k.split(',').map((s) => s.trim()).filter(Boolean) : [];
  const seoKeywords = Array.from(
    new Set([
      ...baseKeywords,
      c.t,
      `${c.t} case explained in simple words`,
      `${c.t} summary`,
      `${c.c} landmark case India`,
      c.n || '',
      'Indian court judgment summary',
      'Take by Pleadings',
      'Pleadings',
    ].filter(Boolean))
  );

  return {
    title: shareCopy.seoTitle,
    description: seoDescription,
    keywords: seoKeywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'article',
      url: canonicalUrl,
      title: shareCopy.ogTitle,
      description: shareCopy.ogDescription,
      siteName: 'Take by Pleadings',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          type: 'image/png',
          alt: `${c.t} — Case Explained | Take by Pleadings`,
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

  if (!c || c.status !== 'published') {
    notFound();
  }

  const allCases = await caseStore.getPublishedSummaries();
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
  const seoDescription = buildSeoCaseDescription(c, breakdown.dailyLife);
  const baseUrl = getStaticSiteUrl();
  const canonicalUrl = `${baseUrl}/case/${encodeURIComponent(c.s)}`;

  const safeSrc = sanitizeHttpUrl(c.src, '');
  const judgmentUrl =
    safeSrc ||
    `https://indiankanoon.org/search/?formInput=${encodeURIComponent(`"${c.t}"`)}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: shareCopy.seoTitle,
        alternativeHeadline: c.t,
        description: seoDescription,
        about: [breakdown.question, c.l || c.c].filter(Boolean),
        articleSection: c.c,
        datePublished: c.created_at || `${c.y}-01-01`,
        dateModified: c.updated_at || c.created_at || `${c.y}-01-01`,
        mainEntityOfPage: canonicalUrl,
        url: canonicalUrl,
        image: `${baseUrl}/case/${encodeURIComponent(c.s)}/opengraph-image`,
        author: {
          '@type': 'Organization',
          name: 'Take by Pleadings Legal Team',
          alternateName: 'Pleadings Legal Team',
        },
        publisher: {
          '@type': 'Organization',
          name: 'Take by Pleadings',
          alternateName: ['Take', 'Take by Pleadings India'],
          url: baseUrl,
          parentOrganization: {
            '@type': 'Organization',
            name: 'Pleadings',
            alternateName: ['Pleadings India', 'pleadings.in'],
            url: baseUrl,
          },
          logo: {
            '@type': 'ImageObject',
            url: `${baseUrl}/icon-192.png?v=3`,
          },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Explore', item: `${baseUrl}/explore` },
          { '@type': 'ListItem', position: 3, name: c.t, item: canonicalUrl },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `What happened in ${c.t}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: breakdown.facts || c.w || c.sum,
            },
          },
          {
            '@type': 'Question',
            name: `What did the court decide in ${c.t}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: breakdown.decision || c.r,
            },
          },
          {
            '@type': 'Question',
            name: `What does ${c.t} mean in daily life?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: breakdown.dailyLife || c.i,
            },
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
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
