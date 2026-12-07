import type { NextRequest } from 'next/server';

const rateMap = new Map<string, { count: number; resetAt: number }>();

/**
 * Resolves client IP preferring platform-verified headers to reduce X-Forwarded-For spoofing risk.
 */
export function getVerifiedClientIp(req: NextRequest): string {
  const vercelFwd = req.headers.get('x-vercel-forwarded-for');
  if (vercelFwd) return vercelFwd.split(',')[0].trim();

  const cfIp = req.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();

  const netlifyIp = req.headers.get('x-nf-client-connection-ip');
  if (netlifyIp) return netlifyIp.trim();

  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp.trim();

  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();

  return '127.0.0.1';
}

/**
 * In-memory per-instance rate limiter; returns true if the request is permitted.
 */
export function checkRateLimit(bucketKey: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateMap.get(bucketKey);

  if (entry && entry.resetAt > now) {
    if (entry.count >= maxRequests) {
      return false;
    }
    entry.count += 1;
    return true;
  }

  rateMap.set(bucketKey, { count: 1, resetAt: now + windowMs });

  if (rateMap.size > 5000) {
    for (const [k, v] of rateMap.entries()) {
      if (v.resetAt <= now) {
        rateMap.delete(k);
      }
    }
  }

  return true;
}
