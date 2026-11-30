import type { NextRequest } from "next/server";

/**
 * Failed-sign-in limiter. In memory, per server instance: it slows down password guessing
 * without writing to storage on every failure. It is not a global guarantee (instances do not
 * share counts), so passwords must still be strong; the admin and shop passwords are required
 * to be long random strings.
 */
const WINDOW_MS = 15 * 60_000;
const MAX_FAILURES = 10;
const failures = new Map<string, { count: number; first: number }>();

export function clientIp(req: NextRequest) {
  return req.headers.get("x-nf-client-connection-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

function sweep(now: number) {
  if (failures.size < 5000) return;
  for (const [key, entry] of failures) if (now - entry.first > WINDOW_MS) failures.delete(key);
}

/** Seconds to wait before another attempt is allowed for any of `keys`, or 0. */
export function retryAfter(keys: string[], now = Date.now()) {
  let wait = 0;
  for (const key of keys) {
    const entry = failures.get(key);
    if (!entry) continue;
    if (now - entry.first > WINDOW_MS) { failures.delete(key); continue; }
    if (entry.count >= MAX_FAILURES) wait = Math.max(wait, Math.ceil((entry.first + WINDOW_MS - now) / 1000));
  }
  return wait;
}

export function recordFailure(keys: string[], now = Date.now()) {
  sweep(now);
  for (const key of keys) {
    const entry = failures.get(key);
    if (!entry || now - entry.first > WINDOW_MS) failures.set(key, { count: 1, first: now });
    else entry.count++;
  }
}

export function clearFailures(keys: string[]) {
  for (const key of keys) failures.delete(key);
}
