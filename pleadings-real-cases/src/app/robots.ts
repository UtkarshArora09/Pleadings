import type { MetadataRoute } from 'next';
import { resolveSiteUrl } from '../lib/siteUrl';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function robots(): Promise<MetadataRoute.Robots> {
  const baseUrl = await resolveSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/explore',
          '/latest',
          '/case/',
          '/contribute',
          '/about',
          '/favicon.ico',
          '/favicon-48.png',
          '/favicon-96.png',
          '/icon-192.png',
          '/icon.svg',
          '/sitemap.xml',
        ],
        disallow: ['/admin', '/admin/', '/api/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
