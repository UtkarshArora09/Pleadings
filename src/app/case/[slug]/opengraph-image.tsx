import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { caseStore } from '../../../lib/caseStore.ts';
import { estimateReadTime } from '../../../lib/readTime.ts';
import { buildBriefHook, buildShortVerdict, trimAtBoundary } from '../../../lib/shareCard.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const alt = 'Pleadings — Landmark Indian Case Summary';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpe?g|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_MIME_RE = /^image\/(png|jpe?g|gif)/i;

async function loadRasterPhoto(img?: string): Promise<string | null> {
  if (!img || typeof img !== 'string') return null;
  const trimmed = img.trim();
  if (!trimmed) return null;

  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed.length <= 5_000_000 ? trimmed : null;
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    try {
      const publicRoot = join(process.cwd(), 'public');
      const resolved = join(publicRoot, trimmed.replace(/^\/+/, ''));
      if (!resolved.startsWith(publicRoot)) return null;
      const buf = await readFile(resolved);
      if (buf.byteLength > 4_000_000) return null;
      const lower = trimmed.toLowerCase();
      const mime = lower.endsWith('.png')
        ? 'image/png'
        : lower.endsWith('.gif')
        ? 'image/gif'
        : lower.endsWith('.jpg') || lower.endsWith('.jpeg')
        ? 'image/jpeg'
        : null;
      if (!mime) return null;
      return `data:${mime};base64,${buf.toString('base64')}`;
    } catch {
      return null;
    }
  }

  if (/^https?:\/\//i.test(trimmed)) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch(trimmed, {
        signal: controller.signal,
        headers: { Accept: 'image/png,image/jpeg,image/gif,*/*;q=0.5' },
      });
      if (!res.ok) return null;
      const contentTypeHeader = res.headers.get('content-type') || '';
      const mimeMatch = contentTypeHeader.match(SAFE_MIME_RE);
      if (!mimeMatch) return null;
      const arrayBuf = await res.arrayBuffer();
      if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 4_000_000) return null;
      const mime = `image/${mimeMatch[1].toLowerCase() === 'jpg' ? 'jpeg' : mimeMatch[1].toLowerCase()}`;
      return `data:${mime};base64,${Buffer.from(arrayBuf).toString('base64')}`;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const c = await caseStore.getCaseBySlug(slug);

  if (!c) {
    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: 'linear-gradient(135deg, #111110 0%, #1c1917 65%, #271717 100%)',
            color: '#ffffff',
            padding: '54px 64px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ width: '10px', height: '32px', background: '#dc2626', borderRadius: '3px' }} />
            <div style={{ fontSize: '26px', fontWeight: 700, letterSpacing: '0.14em' }}>PLEADINGS</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ fontSize: '58px', fontWeight: 700, lineHeight: 1.12 }}>
              Indian law, made clear.
            </div>
            <div style={{ fontSize: '26px', color: '#d6d3d1', lineHeight: 1.4 }}>
              Plain-English explanations of real Supreme Court and High Court judgments.
            </div>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderTop: '1px solid rgba(255,255,255,0.14)',
              paddingTop: '24px',
            }}
          >
            <div style={{ fontSize: '20px', color: '#a8a29e' }}>pleadings.in</div>
            <div
              style={{
                display: 'flex',
                background: '#dc2626',
                color: '#ffffff',
                fontSize: '20px',
                fontWeight: 700,
                padding: '12px 26px',
                borderRadius: '999px',
              }}
            >
              Explore Cases →
            </div>
          </div>
        </div>
      ),
      { ...size }
    );
  }

  const readTime = estimateReadTime(c);
  const titleText = trimAtBoundary(c.t, 92);
  const briefText = buildBriefHook(c, 132);
  const verdictText = buildShortVerdict(c.o, 56);
  const casePhoto = await loadRasterPhoto(c.img);

  const titleFontSize =
    titleText.length > 68 ? 34 : titleText.length > 46 ? 40 : 46;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #111110 0%, #1c1917 62%, #2b1615 100%)',
          color: '#ffffff',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Top crimson accent strip */}
        <div style={{ width: '100%', height: '8px', background: '#dc2626', display: 'flex' }} />

        {/* Subtle editorial watermark year */}
        {c.y ? (
          <div
            style={{
              position: 'absolute',
              right: '40px',
              top: '64px',
              fontSize: '210px',
              fontWeight: 700,
              color: 'rgba(255, 255, 255, 0.045)',
              letterSpacing: '-0.04em',
              lineHeight: 1,
              display: 'flex',
            }}
          >
            {String(c.y)}
          </div>
        ) : null}

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            flex: 1,
            padding: '38px 56px 42px',
          }}
        >
          {/* Header Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <line x1="12" y1="3" x2="12" y2="20" stroke="#ef4444" strokeWidth="2" />
                <line x1="6" y1="20" x2="18" y2="20" stroke="#ef4444" strokeWidth="2" />
                <line x1="4" y1="7" x2="20" y2="7" stroke="#ffffff" strokeWidth="2" />
                <path d="M4 7 L2 13 L6 13 Z" stroke="#ffffff" strokeWidth="1.5" fill="none" />
                <path d="M20 7 L18 13 L22 13 Z" stroke="#ffffff" strokeWidth="1.5" fill="none" />
              </svg>
              <div
                style={{
                  fontSize: '22px',
                  fontWeight: 700,
                  letterSpacing: '0.14em',
                  color: '#ffffff',
                }}
              >
                PLEADINGS
              </div>
              <div style={{ fontSize: '18px', color: '#a8a29e' }}>·</div>
              <div style={{ fontSize: '16px', color: '#d6d3d1', letterSpacing: '0.04em' }}>
                INDIAN LAW, MADE CLEAR
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  display: 'flex',
                  padding: '7px 16px',
                  borderRadius: '999px',
                  background: 'rgba(220, 38, 38, 0.18)',
                  border: '1px solid rgba(248, 113, 113, 0.45)',
                  color: '#fca5a5',
                  fontSize: '16px',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                }}
              >
                {c.c}
              </div>
              {c.y ? (
                <div
                  style={{
                    display: 'flex',
                    padding: '7px 14px',
                    borderRadius: '999px',
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.16)',
                    color: '#f5f5f4',
                    fontSize: '16px',
                    fontWeight: 700,
                  }}
                >
                  {String(c.y)}
                </div>
              ) : null}
            </div>
          </div>

          {/* Main Editorial Split */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '38px',
              width: '100%',
              marginTop: '14px',
              marginBottom: '14px',
            }}
          >
            {/* Copy Column */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                gap: '18px',
              }}
            >
              <div
                style={{
                  fontSize: `${titleFontSize}px`,
                  fontWeight: 700,
                  lineHeight: 1.15,
                  color: '#ffffff',
                }}
              >
                {titleText}
              </div>

              <div
                style={{
                  fontSize: '23px',
                  lineHeight: 1.42,
                  color: '#e7e5e4',
                }}
              >
                {briefText}
              </div>

              {verdictText ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    marginTop: '4px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      background: 'rgba(255, 255, 255, 0.08)',
                      borderLeft: '4px solid #dc2626',
                      color: '#fde68a',
                      fontSize: '18px',
                    }}
                  >
                    {`Verdict: ${verdictText}`}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Visual Exhibit Column */}
            {casePhoto ? (
              <div
                style={{
                  width: '410px',
                  height: '330px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#f6f3ec',
                  borderRadius: '14px',
                  border: '2px solid rgba(255, 255, 255, 0.18)',
                  padding: '10px',
                  flexShrink: 0,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={casePhoto}
                  alt={c.t}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                  }}
                />
              </div>
            ) : (
              <div
                style={{
                  width: '280px',
                  height: '310px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '16px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  borderRadius: '14px',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  padding: '24px',
                  flexShrink: 0,
                }}
              >
                <svg width="86" height="86" viewBox="0 0 24 24" fill="none">
                  <line x1="12" y1="3" x2="12" y2="20" stroke="#ef4444" strokeWidth="1.5" />
                  <line x1="5" y1="20" x2="19" y2="20" stroke="#ef4444" strokeWidth="1.5" />
                  <line x1="3" y1="7" x2="21" y2="7" stroke="#f5f5f4" strokeWidth="1.5" />
                  <path d="M3 7 L1 14 L5 14 Z" stroke="#f5f5f4" strokeWidth="1.2" fill="none" />
                  <path d="M21 7 L19 14 L23 14 Z" stroke="#f5f5f4" strokeWidth="1.2" fill="none" />
                </svg>
                <div
                  style={{
                    fontSize: '40px',
                    fontWeight: 700,
                    color: '#f5f5f4',
                    letterSpacing: '0.04em',
                  }}
                >
                  {c.y ? String(c.y) : 'CASE'}
                </div>
                <div
                  style={{
                    fontSize: '14px',
                    color: '#fca5a5',
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                  }}
                >
                  CASE BRIEF
                </div>
              </div>
            )}
          </div>

          {/* Footer CTA Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              borderTop: '1px solid rgba(255, 255, 255, 0.14)',
              paddingTop: '20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '19px', color: '#d6d3d1' }}>
              <span>{`${readTime} min read`}</span>
              <span style={{ color: '#78716c' }}>·</span>
              <span>Plain-English Case Breakdown &amp; Original Judgment</span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: '#dc2626',
                color: '#ffffff',
                fontSize: '20px',
                fontWeight: 700,
                padding: '12px 26px',
                borderRadius: '999px',
              }}
            >
              Read Full Case →
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
