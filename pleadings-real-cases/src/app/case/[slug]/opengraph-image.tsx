import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { caseStore } from '../../../lib/caseStore.ts';
import { estimateReadTime } from '../../../lib/readTime.ts';
import { trimAtBoundary } from '../../../lib/shareCard.ts';
import { buildWhatThisMeans } from '../../../lib/whatThisMeans.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const alt = 'Pleadings — Case Explained in Simple Words';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

let cachedLogoDataUri: string | null | undefined;

async function getLogoDataUri(): Promise<string | null> {
  if (cachedLogoDataUri !== undefined) return cachedLogoDataUri;
  const candidates = [
    join(process.cwd(), 'public', 'logo.png'),
    join(process.cwd(), 'pleadings-real-cases', 'public', 'logo.png'),
  ];
  for (const filePath of candidates) {
    try {
      const buf = await readFile(filePath);
      cachedLogoDataUri = `data:image/png;base64,${buf.toString('base64')}`;
      return cachedLogoDataUri;
    } catch {}
  }
  cachedLogoDataUri = null;
  return null;
}

function resolveDisplayDomain(): string {
  const configured = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    process.env.URL ||
    'https://pleadings.in'
  ).trim();
  return configured.replace(/^https?:\/\//i, '').replace(/\/.*$/, '') || 'pleadings.in';
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const c = await caseStore.getCaseBySlug(slug);
  const logoUri = await getLogoDataUri();
  const domain = resolveDisplayDomain();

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
            background: '#f9f7f2',
            color: '#18181b',
          }}
        >
          <div style={{ width: '100%', height: '8px', background: '#b91c1c', display: 'flex' }} />
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              flex: 1,
              padding: '36px 56px 32px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              {logoUri ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUri} alt="Pleadings" style={{ height: '38px', width: '142px', objectFit: 'contain' }} />
              ) : (
                <div style={{ fontSize: '34px', fontWeight: 700, color: '#111110' }}>Pleadings</div>
              )}
              <div style={{ fontSize: '15px', fontWeight: 700, letterSpacing: '0.09em', color: '#57534e' }}>
                INDIAN LAW, MADE CLEAR
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ fontSize: '48px', fontWeight: 700, lineHeight: 1.15, color: '#18181b' }}>
                Real Indian Court Judgments in Simple Words
              </div>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  background: '#111110',
                  borderRadius: '14px',
                  padding: '20px 26px',
                  color: '#ffffff',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.09em', color: '#ef4444' }}>
                  WHAT IT MEANS FOR YOU
                </div>
                <div style={{ fontSize: '22px', fontWeight: 700, lineHeight: 1.38 }}>
                  Understand every landmark ruling with Facts, Question, Decision, and Daily-Life Impact.
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderTop: '1px solid #e5e2dc',
                paddingTop: '16px',
              }}
            >
              <div style={{ fontSize: '18px', color: '#57534e' }}>Read the full story</div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#b91c1c' }}>{`${domain} ›`}</div>
            </div>
          </div>
        </div>
      ),
      { ...size }
    );
  }

  const readTime = estimateReadTime(c);
  const breakdown = buildWhatThisMeans(c);
  const titleText = trimAtBoundary(c.t, 76);
  const questionText = trimAtBoundary(breakdown.question, 118);
  const decisionText = trimAtBoundary(breakdown.decision, 132);
  const dailyLifeText = trimAtBoundary(breakdown.dailyLife, 122);
  const categoryBadge = `${(c.c || 'LANDMARK CASE').toUpperCase()} · ${c.y}`;

  const titleFontSize =
    titleText.length > 58 ? 34 : titleText.length > 38 ? 40 : 46;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: '#f9f7f2',
          color: '#18181b',
        }}
      >
        {/* Top Crimson Brand Accent Bar */}
        <div style={{ width: '100%', height: '8px', background: '#b91c1c', display: 'flex' }} />

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            flex: 1,
            padding: '28px 56px 26px',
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
            {logoUri ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUri}
                alt="Pleadings"
                style={{ height: '38px', width: '142px', objectFit: 'contain' }}
              />
            ) : (
              <div style={{ fontSize: '34px', fontWeight: 700, color: '#111110' }}>Pleadings</div>
            )}

            <div
              style={{
                fontSize: '15px',
                fontWeight: 700,
                letterSpacing: '0.09em',
                color: '#57534e',
              }}
            >
              {`CASE EXPLAINED · ${readTime} MIN READ`}
            </div>
          </div>

          {/* Category Pill + Case Title */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
            <div style={{ display: 'flex' }}>
              <div
                style={{
                  display: 'flex',
                  padding: '5px 15px',
                  borderRadius: '999px',
                  border: '1.5px solid #b91c1c',
                  color: '#b91c1c',
                  fontSize: '13px',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                }}
              >
                {categoryBadge}
              </div>
            </div>

            <div
              style={{
                fontSize: `${titleFontSize}px`,
                fontWeight: 700,
                lineHeight: 1.12,
                color: '#18181b',
                letterSpacing: '-0.02em',
              }}
            >
              {titleText}
            </div>
          </div>

          {/* THE QUESTION & THE DECISION */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '4px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div
                style={{
                  fontSize: '13px',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  color: '#b91c1c',
                }}
              >
                THE QUESTION
              </div>
              <div
                style={{
                  fontSize: '21px',
                  fontWeight: 700,
                  lineHeight: 1.3,
                  color: '#18181b',
                }}
              >
                {questionText}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div
                style={{
                  fontSize: '13px',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  color: '#b91c1c',
                }}
              >
                THE DECISION
              </div>
              <div
                style={{
                  fontSize: '19px',
                  lineHeight: 1.35,
                  color: '#44403c',
                }}
              >
                {decisionText}
              </div>
            </div>
          </div>

          {/* Dark "WHAT IT MEANS FOR YOU" Highlight Box */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              background: '#111110',
              borderRadius: '14px',
              padding: '16px 24px',
              marginTop: '6px',
            }}
          >
            <div
              style={{
                fontSize: '12.5px',
                fontWeight: 700,
                letterSpacing: '0.09em',
                color: '#ef4444',
              }}
            >
              WHAT IT MEANS FOR YOU
            </div>
            <div
              style={{
                fontSize: '21px',
                fontWeight: 700,
                lineHeight: 1.32,
                color: '#ffffff',
              }}
            >
              {dailyLifeText}
            </div>
          </div>

          {/* Footer Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              borderTop: '1px solid #e5e2dc',
              paddingTop: '12px',
              marginTop: '4px',
            }}
          >
            <div style={{ fontSize: '17px', color: '#57534e' }}>Read the full story</div>
            <div style={{ fontSize: '19px', fontWeight: 700, color: '#b91c1c' }}>{`${domain} ›`}</div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
