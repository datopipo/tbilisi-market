import { NextRequest, NextResponse } from "next/server";
import { authenticated, configured, COOKIE, equal, HOURS, sameOrigin, session } from "@/lib/admin/auth";
import { clearFailures, clientIp, recordFailure, retryAfter } from "@/lib/rate-limit";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
export async function GET(req: NextRequest) {
  return NextResponse.json({ authenticated: authenticated(req), configured: configured() }, { headers });
}
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Invalid origin." }, { status: 403, headers });
  if (!configured()) return NextResponse.json({ error: "Set ADMIN_PASSWORD to a random password of at least 20 characters on the server." }, { status: 503, headers });
  const limitKeys = ["admin:" + clientIp(req)];
  const wait = retryAfter(limitKeys);
  if (wait) return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429, headers: { ...headers, "Retry-After": String(wait) } });
  const raw = await req.text();
  if (raw.length > 1024) return NextResponse.json({ error: "Request too large." }, { status: 413, headers });
  let password: unknown;
  try { password = JSON.parse(raw).password; } catch { /* invalid body */ }
  if (typeof password !== "string" || !equal(password, process.env.ADMIN_PASSWORD!)) {
    recordFailure(limitKeys);
    await new Promise(resolve => setTimeout(resolve, 700));
    return NextResponse.json({ error: "Incorrect password." }, { status: 401, headers });
  }
  clearFailures(limitKeys);
  const response = NextResponse.json({ authenticated: true }, { headers });
  response.cookies.set(COOKIE, session(), { httpOnly: true, secure: req.nextUrl.protocol === "https:", sameSite: "strict", path: "/api/admin", maxAge: HOURS });
  return response;
}
export async function DELETE(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Invalid origin." }, { status: 403, headers });
  const response = NextResponse.json({ authenticated: false }, { headers });
  response.cookies.set(COOKIE, "", { httpOnly: true, sameSite: "strict", path: "/api/admin", maxAge: 0 });
  return response;
}
