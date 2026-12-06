import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { ownerHash } from './auth';
import { transact } from './store';

/**
 * Sign in with Google (OAuth 2.0 authorization-code flow, no extra packages).
 * Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, and the redirect URI
 * <site>/api/commerce/google/callback registered in Google Cloud Console.
 */
export const GOOGLE_STATE_COOKIE = 'tm_google_state';
export const googleConfigured = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const redirectUri = (req: NextRequest) => `${req.nextUrl.origin}/api/commerce/google/callback`;

export function authorizeUrl(req: NextRequest, state: string) {
  const q = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri(req),
    response_type: 'code',
    scope: 'openid email',
    state,
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

/** Trades the code for an ID token and has Google verify it; returns the verified email and account id. */
export async function verifiedGoogleUser(req: NextRequest, code: string): Promise<{ email: string; sub: string } | null> {
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri(req),
      grant_type: 'authorization_code',
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!tokenRes.ok) return null;
  const idToken = (await tokenRes.json())?.id_token;
  if (typeof idToken !== 'string') return null;
  const infoRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, { signal: AbortSignal.timeout(8000) });
  if (!infoRes.ok) return null;
  const info = await infoRes.json();
  const email = typeof info?.email === 'string' ? info.email.trim().toLowerCase() : '';
  const verified = info?.email_verified === true || info?.email_verified === 'true';
  if (info?.aud !== process.env.GOOGLE_CLIENT_ID || !verified || !email || typeof info?.sub !== 'string') return null;
  return { email, sub: info.sub };
}

/** Finds the account for this Google user (or the account with the same verified email) or creates one, then opens a session. */
export async function signInGoogleUser(user: { email: string; sub: string }, token: string, oldGuest: string | null) {
  await transact((db) => {
    db.customers ??= {};
    db.customerSessions ??= {};
    const all = Object.values(db.customers);
    let account = all.find((c) => c.google === user.sub) ?? all.find((c) => c.email === user.email);
    if (!account) {
      const id = randomUUID();
      account = db.customers[id] = { id, email: user.email, hash: '', google: user.sub };
    } else if (!account.google) {
      account.google = user.sub;
    }
    if (oldGuest) {
      const guest = ownerHash(oldGuest);
      if (!db.customerSessions[guest]) for (const o of db.orders) if (o.owner === guest) o.owner = 'account:' + account.id;
      delete db.customerSessions[guest];
    }
    db.customerSessions[ownerHash(token)] = { user: account.id, expires: Date.now() + 30 * 86400000 };
  });
}
