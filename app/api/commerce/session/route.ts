import { NextRequest, NextResponse } from 'next/server';
import { credentials, enabled, sellerIdentity, sellerSession, SELLER_COOKIE, CUSTOMER_COOKIE, customerIdentity, newCustomer } from '@/lib/commerce/auth';
import { equal, sameOrigin } from '@/lib/admin/auth';
import { clearFailures, clientIp, recordFailure, retryAfter } from '@/lib/rate-limit';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };
export async function GET(req: NextRequest) {
  const response = NextResponse.json({ enabled: enabled(), sellerId: sellerIdentity(req) }, { headers });
  if (enabled() && !customerIdentity(req)) response.cookies.set(CUSTOMER_COOKIE, newCustomer(), { httpOnly: true, secure: req.nextUrl.protocol === 'https:', sameSite: 'strict', path: '/api/commerce', maxAge: 86400 * 30 });
  return response;
}
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Invalid origin.' }, { status: 403 });
  if (!enabled()) return NextResponse.json({ error: 'Shared sandbox is not configured.' }, { status: 503 });
  const limitKeys = ['seller:' + clientIp(req)];
  const wait = retryAfter(limitKeys);
  if (wait) return NextResponse.json({ error: 'ძალიან ბევრი მცდელობა. სცადეთ მოგვიანებით.' }, { status: 429, headers: { ...headers, 'Retry-After': String(wait) } });
  const raw = await req.text();
  if (raw.length > 2048) return NextResponse.json({ error: 'Request too large.' }, { status: 413 });
  let body; try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  const accounts = credentials();
  const expected = typeof body?.sellerId === "string" && Object.hasOwn(accounts, body.sellerId) ? accounts[body.sellerId] : undefined;
  if (!expected || typeof body.password !== 'string' || !equal(expected, body.password)) {
    recordFailure(limitKeys);
    await new Promise(resolve => setTimeout(resolve, 700));
    return NextResponse.json({ error: 'მაღაზია ან პაროლი არასწორია.' }, { status: 401, headers });
  }
  clearFailures(limitKeys);
  const response = NextResponse.json({ sellerId: body.sellerId }, { headers });
  response.cookies.set(SELLER_COOKIE, sellerSession(body.sellerId), { httpOnly: true, secure: req.nextUrl.protocol === 'https:', sameSite: 'strict', path: '/api/commerce', maxAge: 8 * 3600 });
  return response;
}
export async function DELETE(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Invalid origin.' }, { status: 403 });
  const response = NextResponse.json({ sellerId: null }, { headers });
  response.cookies.set(SELLER_COOKIE, '', { httpOnly: true, secure: req.nextUrl.protocol === 'https:', sameSite: 'strict', path: '/api/commerce', maxAge: 0 }); return response;
}
