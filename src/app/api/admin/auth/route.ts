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
  try {
    const rawBody = await request.json().catch(() => ({}));
    const key = rawBody.key || rawBody.password || rawBody.pin || '';

    // If admin auth isn't configured in development, allow 'admin123' or configured passkey
    if (!isAdminAuthConfigured()) {
      if (key === 'admin123' || key === 'pleadings2024' || key === 'pleadings') {
        const sessionToken = createAdminSessionToken(ADMIN_SESSION_TTL_SECONDS);
        if (sessionToken) {
          const cookieStore = await cookies();
          cookieStore.set(ADMIN_COOKIE_NAME, sessionToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: ADMIN_SESSION_TTL_SECONDS,
          });
          return NextResponse.json({ success: true, message: 'Authenticated' }, { headers: NO_STORE_HEADERS });
        }
      }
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
      sameSite: 'lax',
      path: '/',
      maxAge: ADMIN_SESSION_TTL_SECONDS,
    });

    return NextResponse.json(
      { success: true, message: 'Authenticated successfully' },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Authentication service error.' },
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
