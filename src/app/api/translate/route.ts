import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getVerifiedClientIp } from '../../../lib/rateLimit';

const MAX_ITEMS = 20;
const CACHE = new Map<string, Record<string, string>>();

async function translateViaGoogleGtx(text: string): Promise<string> {
  const clean = (text || '').trim();
  if (!clean) return '';

  const url =
    'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=hi&dt=t&q=' +
    encodeURIComponent(clean.slice(0, 4000));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) return clean;
    const data = await res.json();
    if (!Array.isArray(data) || !Array.isArray(data[0])) return clean;
    const joined = data[0]
      .map((chunk: any) => (Array.isArray(chunk) && typeof chunk[0] === 'string' ? chunk[0] : ''))
      .join('')
      .trim();
    return joined || clean;
  } catch {
    return clean;
  } finally {
    clearTimeout(timer);
  }
}

async function translateMapViaGemini(fields: Record<string, string>): Promise<Record<string, string> | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
      {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [
              {
                text:
                  'Translate the JSON object string values from English into clear, natural, plain everyday Hindi (Devanagari script). Keep case party names readable in Hindi transliteration, preserve exact numbers/sections/dates accurately, keep all JSON keys identical, and return valid JSON only.',
              },
            ],
          },
          contents: [{ parts: [{ text: JSON.stringify(fields) }] }],
          generationConfig: { response_mime_type: 'application/json' },
        }),
      }
    );
    if (!res.ok) return null;
    const j = await res.json();
    const raw = j.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]);
    const out: Record<string, string> = {};
    for (const key of Object.keys(fields)) {
      out[key] = typeof parsed[key] === 'string' && parsed[key].trim() ? parsed[key].trim() : fields[key];
    }
    return out;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function translateMapViaAnthropic(fields: Record<string, string>): Promise<Record<string, string> | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-20241022',
        max_tokens: 4000,
        system:
          'Translate every value in the input JSON object from English to clear, plain Hindi (Devanagari script) suitable for ordinary Indian readers. Keep all keys identical and return JSON only.',
        messages: [{ role: 'user', content: JSON.stringify(fields) }],
      }),
    });
    if (!res.ok) return null;
    const j = await res.json();
    const text = (j.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]);
    const out: Record<string, string> = {};
    for (const key of Object.keys(fields)) {
      out[key] = typeof parsed[key] === 'string' && parsed[key].trim() ? parsed[key].trim() : fields[key];
    }
    return out;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: NextRequest) {
  const clientIp = getVerifiedClientIp(request);
  if (!checkRateLimit(`translate:${clientIp}`, 30, 60 * 1000)) {
    return NextResponse.json(
      { success: false, error: 'Too many translation requests. Please wait a minute.' },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const rawFields = body?.fields;

    if (!rawFields || typeof rawFields !== 'object' || Array.isArray(rawFields)) {
      return NextResponse.json(
        { success: false, error: 'Invalid translation payload.' },
        { status: 400 }
      );
    }

    const entries = Object.entries(rawFields)
      .slice(0, MAX_ITEMS)
      .filter(([, val]) => typeof val === 'string' && val.trim().length > 0)
      .map(([k, v]) => [k, String(v).trim().slice(0, 3500)] as const);

    if (entries.length === 0) {
      return NextResponse.json({ success: true, translated: {} });
    }

    const inputMap: Record<string, string> = Object.fromEntries(entries);
    const cacheKey = crypto.createHash('sha256').update(JSON.stringify(inputMap)).digest('hex');

    const cached = CACHE.get(cacheKey);
    if (cached) {
      return NextResponse.json({ success: true, translated: cached, cached: true });
    }

    let translated: Record<string, string> | null =
      (await translateMapViaGemini(inputMap)) || (await translateMapViaAnthropic(inputMap));

    if (!translated) {
      const results = await Promise.all(
        entries.map(async ([key, val]) => [key, await translateViaGoogleGtx(val)] as const)
      );
      translated = Object.fromEntries(results);
    }

    if (CACHE.size > 500) {
      CACHE.clear();
    }
    CACHE.set(cacheKey, translated);

    return NextResponse.json({ success: true, translated });
  } catch (error) {
    console.error('Translation API error:', error);
    return NextResponse.json(
      { success: false, error: 'Translation failed.' },
      { status: 500 }
    );
  }
}
