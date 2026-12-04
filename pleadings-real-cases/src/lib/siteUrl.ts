import { headers } from 'next/headers';

export const DEFAULT_CANONICAL_URL = 'https://www.pleadings.in';

export function getStaticSiteUrl(): string {
  const configured = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    process.env.URL ||
    ''
  ).trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    const clean = configured.replace(/\/+$/, '');
    if (clean === 'https://pleadings.in' || clean === 'http://pleadings.in') {
      return DEFAULT_CANONICAL_URL;
    }
    return clean;
  }
  return DEFAULT_CANONICAL_URL;
}

export async function resolveSiteUrl(): Promise<string> {
  const configured = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    process.env.URL ||
    ''
  ).trim();

  try {
    const hdrs = await headers();
    const host = (hdrs.get('x-forwarded-host') || hdrs.get('host') || '').trim();
    if (host) {
      const proto =
        (hdrs.get('x-forwarded-proto') || '').split(',')[0].trim() ||
        (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
      if (host.toLowerCase() === 'pleadings.in') {
        return DEFAULT_CANONICAL_URL;
      }
      return `${proto}://${host}`;
    }
  } catch {}

  if (configured && /^https?:\/\//i.test(configured)) {
    const clean = configured.replace(/\/+$/, '');
    if (clean === 'https://pleadings.in' || clean === 'http://pleadings.in') {
      return DEFAULT_CANONICAL_URL;
    }
    return clean;
  }

  return DEFAULT_CANONICAL_URL;
}
