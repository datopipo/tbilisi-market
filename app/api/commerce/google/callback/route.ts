import { NextRequest, NextResponse } from 'next/server';
import { equal } from '@/lib/admin/auth';
import { CUSTOMER_COOKIE, enabled, newCustomer } from '@/lib/commerce/auth';
import { googleConfigured, GOOGLE_STATE_COOKIE, signInGoogleUser, verifiedGoogleUser } from '@/lib/commerce/google';
import { isStorageError } from '@/lib/commerce/store';

export const dynamic = 'force-dynamic';

/** Google sends the person back here. Checks the state, verifies the account with Google, opens a session and returns home. */
export async function GET(req: NextRequest) {
  const back = (result: string) => {
    const res = NextResponse.redirect(new URL(`/?signin=${result}`, req.url));
    res.cookies.set(GOOGLE_STATE_COOKIE, '', { path: '/api/commerce/google', maxAge: 0 });
    return res;
  };
  if (!enabled() || !googleConfigured()) return back('google-unavailable');
  const [state, guest] = (req.cookies.get(GOOGLE_STATE_COOKIE)?.value ?? '').split('.');
  const code = req.nextUrl.searchParams.get('code');
  const returned = req.nextUrl.searchParams.get('state') ?? '';
  if (req.nextUrl.searchParams.get('error')) return back('google-cancelled');
  if (!state || !code || !equal(state, returned)) return back('google-failed');
  try {
    const user = await verifiedGoogleUser(req, code);
    if (!user) return back('google-failed');
    const token = newCustomer();
    await signInGoogleUser(user, token, /^[a-f0-9]{64}$/.test(guest ?? '') ? guest : null);
    const res = back('google-ok');
    res.cookies.set(CUSTOMER_COOKIE, token, { httpOnly: true, secure: req.nextUrl.protocol === 'https:', sameSite: 'strict', path: '/api/commerce', maxAge: 30 * 86400 });
    return res;
  } catch (e) {
    if (isStorageError(e)) return back('google-failed');
    throw e;
  }
}
