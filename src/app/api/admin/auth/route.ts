import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  isAdminAuthConfigured,
  isRequestAuthenticated,
  revokeAdminSessionToken,
  validateAdminCredential,
} from '../../../../lib/auth';
import { checkRateLimit, getVerifiedClientIp } from '../../../../lib/rateLimit';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
};

// GET: Check current authentication status
export async function GET(request: NextRequest) {
  const isAuth = isRequestAuthenticated(request);
  return NextResponse.json({ authenticated: isAuth }, { headers: NO_STORE_HEADERS });
}

// POST: Log in with environment-configured Admin Master Key / Password
export async function POST(request: NextRequest) {
  const clientIp = getVerifiedClientIp(request);
  if (!checkRateLimit(`admin_auth:${clientIp}`, 5, 15 * 60 * 1000)) {
    return NextResponse.json(
      { success: false, error: 'Too many login attempts. Please wait 15 minutes and try again.' },
      { status: 429, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const rawBody = await request.json().catch(() => ({}));
    const key = typeof rawBody?.key === 'string'
      ? rawBody.key
      : typeof rawBody?.password === 'string'
      ? rawBody.password
      : typeof rawBody?.pin === 'string'
      ? rawBody.pin
      : '';

    if (!isAdminAuthConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Administrative authentication is not configured.' },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    if (!validateAdminCredential(key)) {
      return NextResponse.json(
        { success: false, error: 'Invalid Administrative Key. Access Denied.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const sessionToken = createAdminSessionToken(ADMIN_SESSION_TTL_SECONDS);
    if (!sessionToken) {
      return NextResponse.json(
        { success: false, error: 'Unable to initialize secure session.' },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(ADMIN_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: ADMIN_SESSION_TTL_SECONDS,
    });

    return NextResponse.json(
      { success: true, message: 'Authenticated successfully' },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: 'Authentication service error.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

// DELETE: Log out & revoke session token
export async function DELETE(request: NextRequest) {
  const existingToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  revokeAdminSessionToken(existingToken);

  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);

  return NextResponse.json(
    { success: true, message: 'Logged out successfully' },
    { headers: NO_STORE_HEADERS }
  );
}
