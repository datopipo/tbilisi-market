import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const COOKIE = "tm_admin";
export const HOURS = 8 * 60 * 60;
export function configured() { return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 20); }
export function equal(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
function sign(value: string) { return createHmac("sha256", process.env.ADMIN_PASSWORD!).update(value).digest("hex"); }
export function session() {
  const expires = String(Math.floor(Date.now() / 1000) + HOURS);
  return `${expires}.${sign(expires)}`;
}
export function authenticated(req: NextRequest) {
  if (!configured()) return false;
  const [expires, signature] = (req.cookies.get(COOKIE)?.value ?? "").split(".");
  return Boolean(expires && signature && /^\d+$/.test(expires) && Number(expires) > Date.now() / 1000 && equal(signature, sign(expires)));
}
export function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  return origin === new URL(req.url).origin && req.headers.get("sec-fetch-site") !== "cross-site";
}
