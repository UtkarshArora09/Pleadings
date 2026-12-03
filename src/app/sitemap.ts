import type { MetadataRoute } from 'next';
import { caseStore } from '../lib/caseStore';
import { CATEGORIES } from '../lib/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function getSiteUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || '').trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  return 'https://pleadings.in';
}

function resolveValidImageUrl(img: string | undefined, baseUrl: string): string | null {
  if (!img || typeof img !== 'string') return null;
  const trimmed = img.trim();
  if (!trimmed || trimmed.startsWith('data:')) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return `${baseUrl}${trimmed}`;
  return null;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/explore`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/latest`,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/contribute`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/saved`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.4,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = CATEGORIES.map((cat) => ({
    url: `${baseUrl}/explore?cat=${encodeURIComponent(cat)}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.8,
  }));

  let publishedCases: Awaited<ReturnType<typeof caseStore.getPublishedCases>> = [];
  try {
    publishedCases = await caseStore.getPublishedCases();
  } catch (err) {
    console.warn('Sitemap case fetch warning:', err);
  }

  const seenUrls = new Set<string>([
    ...staticRoutes.map((r) => r.url),
    ...categoryRoutes.map((r) => r.url),
  ]);

  const caseRoutes: MetadataRoute.Sitemap = [];
  for (const c of publishedCases) {
    if (!c || !c.s) continue;
    const url = `${baseUrl}/case/${encodeURIComponent(c.s.trim())}`;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);

    const lastModified = c.updated_at
      ? new Date(c.updated_at)
      : c.created_at
      ? new Date(c.created_at)
      : now;

    const coverUrl = resolveValidImageUrl(c.img, baseUrl);
    const secondUrl = resolveValidImageUrl(c.img2, baseUrl);
    const images = [coverUrl, secondUrl].filter((u): u is string => Boolean(u));

    caseRoutes.push({
      url,
      lastModified: Number.isNaN(lastModified.getTime()) ? now : lastModified,
      changeFrequency: 'weekly',
      priority: 0.95,
      ...(images.length > 0 ? { images } : {}),
    });
  }

  return [...staticRoutes, ...caseRoutes, ...categoryRoutes];
}
