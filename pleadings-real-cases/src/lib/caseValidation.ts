import { z } from 'zod';
import { CATEGORIES, type CaseRecord } from './types.ts';

/**
 * Serializes JSON-LD safely for inline <script> injection, preventing </script> breakout XSS.
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * Allows only safe http/https URLs (or safe single-leading-slash relative paths).
 */
export function sanitizeHttpUrl(rawUrl?: string | null, fallback = ''): string {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
    return trimmed;
  }

  const normalized = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? trimmed
    : trimmed.includes('.') && !trimmed.includes(' ')
    ? `https://${trimmed}`
    : '';

  if (!normalized) return fallback;

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

const CategorySchema = z.enum(CATEGORIES as [string, ...string[]]);

const WhatThisMeansSchema = z
  .object({
    facts: z.string().max(1500).optional(),
    question: z.string().max(1000).optional(),
    decision: z.string().max(1500).optional(),
    dailyLife: z.string().max(1500).optional(),
  })
  .optional();

export const AdminCasePayloadSchema = z.object({
  s: z.string().max(120).optional(),
  t: z.string().min(1).max(300).optional(),
  c: CategorySchema.or(z.string().min(1).max(80)).optional(),
  y: z.coerce.number().int().min(1850).max(2100).optional(),
  d: z.string().max(100).optional(),
  n: z.string().max(300).optional(),
  b: z.string().max(400).optional(),
  o: z.string().max(500).optional(),
  l: z.string().max(1000).optional(),
  k: z.string().max(1000).optional(),
  p: z.coerce.number().int().min(1).max(10000).optional(),
  sum: z.string().max(3000).optional(),
  catalog_blurb: z.string().max(3000).optional(),
  w: z.string().max(25000).optional(),
  r: z.string().max(25000).optional(),
  i: z.string().max(25000).optional(),
  what_this_means: WhatThisMeansSchema,
  src: z.string().max(1000).optional(),
  cap: z.string().max(500).optional(),
  x: z.array(z.tuple([z.string().max(300), z.string().max(20000)])).max(12).optional(),
  img: z.string().max(500000).optional(),
  img2: z.string().max(500000).optional(),
  timeline: z
    .array(
      z.object({
        year: z.coerce.number().int().min(1850).max(2100),
        event: z.string().min(1).max(1000),
      })
    )
    .max(30)
    .optional(),
  status: z.enum(['draft', 'published']).optional(),
  latest_mode: z.enum(['24h', 'pinned', 'excluded']).optional(),
  latest_added_at: z.string().max(64).optional(),
  latest_expires_at: z.string().max(64).optional(),
  reviewed_by: z.string().max(120).nullable().optional(),
  evidence: z.record(z.string(), z.unknown()).nullable().optional(),
  report: z.record(z.string(), z.unknown()).nullable().optional(),
});

export function parseAdminCasePayload(rawBody: unknown): Partial<CaseRecord> | null {
  const parsed = AdminCasePayloadSchema.safeParse(rawBody);
  if (!parsed.success) return null;
  const data = parsed.data;
  if (typeof data.src === 'string' && data.src.trim()) {
    data.src = sanitizeHttpUrl(data.src, '');
  }
  return data as Partial<CaseRecord>;
}
