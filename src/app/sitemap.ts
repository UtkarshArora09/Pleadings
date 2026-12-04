import type { MetadataRoute } from 'next';
import { caseStore } from '../lib/caseStore';
import { resolveSiteUrl } from '../lib/siteUrl';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function resolveValidImageUrl(img: string | undefined, baseUrl: string): string | null {
  if (!img || typeof img !== 'string') return null;
  const trimmed = img.trim();
  if (!trimmed || trimmed.startsWith('data:')) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return `${baseUrl}${trimmed}`;
  return null;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = await resolveSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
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
  ];

  let publishedCases: Awaited<ReturnType<typeof caseStore.getPublishedCases>> = [];
  try {
    publishedCases = await caseStore.getPublishedCases();
  } catch (err) {
    console.warn('Sitemap case fetch warning:', err);
  }

  const seenUrls = new Set<string>(staticRoutes.map((r) => r.url));
  const caseRoutes: MetadataRoute.Sitemap = [];

  for (const c of publishedCases) {
    if (!c || !c.s) continue;
    const slug = encodeURIComponent(c.s.trim());
    const url = `${baseUrl}/case/${slug}`;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);

    const lastModified = c.updated_at
      ? new Date(c.updated_at)
      : c.published_at
      ? new Date(c.published_at)
      : c.created_at
      ? new Date(c.created_at)
      : now;

    const coverUrl = resolveValidImageUrl(c.img, baseUrl);
    const secondUrl = resolveValidImageUrl(c.img2, baseUrl);
    const ogCardUrl = `${baseUrl}/case/${slug}/opengraph-image`;
    const images = Array.from(
      new Set([coverUrl, secondUrl, ogCardUrl].filter((u): u is string => Boolean(u)))
    );

    caseRoutes.push({
      url,
      lastModified: Number.isNaN(lastModified.getTime()) ? now : lastModified,
      changeFrequency: 'weekly',
      priority: 0.95,
      ...(images.length > 0 ? { images } : {}),
    });
  }

  return [...staticRoutes, ...caseRoutes];
}
