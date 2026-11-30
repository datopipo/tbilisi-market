import { NextResponse } from "next/server";
import { getStore } from "@netlify/blobs";
import { nodeHttpsFetch } from "@/lib/blobs";
import { withTimeout } from "@/lib/with-timeout";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Storage diagnostics: times one strong read of a probe key through each transport
 * (the default global fetch, Next's unpatched fetch, and node:https). Returns only
 * timings, error messages and which configuration fields exist — never stored data or secrets.
 */
export async function GET() {
  const contextKeys = (() => {
    const raw = process.env.NETLIFY_BLOBS_CONTEXT;
    if (!raw) return null;
    try { return Object.keys(JSON.parse(Buffer.from(raw, "base64").toString("utf8"))); } catch { return ["(unreadable)"]; }
  })();
  const original = (globalThis as { fetch: typeof fetch & { _nextOriginalFetch?: typeof fetch } }).fetch._nextOriginalFetch;
  const transports: Record<string, typeof fetch | undefined> = {
    globalFetch: undefined,
    nextOriginalFetch: original,
    nodeHttps: nodeHttpsFetch as unknown as typeof fetch,
  };
  const probe = async (name: string, f: typeof fetch | undefined) => {
    if (name === "nextOriginalFetch" && !f) return { ok: false, ms: 0, error: "not available" };
    const started = Date.now();
    try {
      await withTimeout(getStore({ name: "tbilisi-commerce", consistency: "strong", ...(f ? { fetch: f } : {}) }).get("__health-probe"), 6000, name + " read");
      return { ok: true, ms: Date.now() - started };
    } catch (e) {
      return { ok: false, ms: Date.now() - started, error: e instanceof Error ? e.message.slice(0, 200) : "error" };
    }
  };
  const results = await Promise.all(Object.entries(transports).map(async ([name, f]) => [name, await probe(name, f)] as const));
  return NextResponse.json({
    node: process.version,
    context: Boolean(process.env.NETLIFY_BLOBS_CONTEXT), contextKeys,
    ...Object.fromEntries(results),
  }, { headers: { "Cache-Control": "no-store" } });
}
