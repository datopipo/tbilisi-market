import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { customerIdentity, enabled } from '@/lib/commerce/auth';
import { authorizeUrl, googleConfigured, GOOGLE_STATE_COOKIE } from '@/lib/commerce/google';

export const dynamic = 'force-dynamic';

/** Starts "Sign in with Google": remembers a one-time state (and this browser's guest session) and sends the person to Google. */
export function GET(req: NextRequest) {
  if (!enabled() || !googleConfigured()) return NextResponse.redirect(new URL('/?signin=google-unavailable', req.url));
  const state = randomBytes(24).toString('hex');
  const guest = customerIdentity(req) ?? '';
  const res = NextResponse.redirect(authorizeUrl(req, state));
  // Lax, not strict: Google's redirect back to the callback is a cross-site navigation.
  res.cookies.set(GOOGLE_STATE_COOKIE, `${state}.${guest}`, { httpOnly: true, secure: req.nextUrl.protocol === 'https:', sameSite: 'lax', path: '/api/commerce/google', maxAge: 600 });
  return res;
}
