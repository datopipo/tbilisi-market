import { getStore } from "@netlify/blobs";
import { request as httpsRequest } from "node:https";

/**
 * Netlify Blobs transport.
 *
 * On the deployed site every Blobs call stalled until our timeout fired, in both
 * consistency modes, even though the Blobs context was present. The default client
 * uses the global `fetch`, which Next.js patches inside route handlers. This module
 * gives the Blobs client its own HTTPS transport on node:https, with a fresh
 * connection per request and a hard per-request timeout, so a stalled socket is
 * aborted (and retried by the Blobs client) instead of hanging the whole request.
 */

const REQUEST_TIMEOUT_MS = 3000;

type FetchInit = { method?: string; headers?: HeadersInit; body?: unknown; signal?: AbortSignal | null };

function toBuffer(body: unknown): Buffer | undefined {
  if (body == null) return undefined;
  if (typeof body === "string") return Buffer.from(body);
  if (body instanceof ArrayBuffer) return Buffer.from(body);
  if (ArrayBuffer.isView(body)) return Buffer.from(body.buffer, body.byteOffset, body.byteLength);
  throw new Error("Unsupported Blobs request body");
}

/** Minimal fetch over node:https; returns a standard Response. */
export function nodeHttpsFetch(input: string | URL | Request, init: FetchInit = {}): Promise<Response> {
  const url = new URL(typeof input === "string" || input instanceof URL ? input.toString() : input.url);
  const body = toBuffer(init.body);
  const headers: Record<string, string> = {};
  new Headers(init.headers).forEach((value, key) => { headers[key] = value; });
  if (body) headers["content-length"] = String(body.length);

  return new Promise<Response>((resolve, reject) => {
    const req = httpsRequest(url, { method: init.method ?? "GET", headers, agent: false }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (chunk: Buffer) => chunks.push(chunk));
      res.on("error", reject);
      res.on("end", () => {
        const responseHeaders = new Headers();
        for (const [key, value] of Object.entries(res.headers)) {
          if (value === undefined) continue;
          for (const v of Array.isArray(value) ? value : [value]) responseHeaders.append(key, v);
        }
        const status = res.statusCode ?? 500;
        const noBody = status === 204 || status === 304 || (init.method ?? "GET").toUpperCase() === "HEAD";
        resolve(new Response(noBody ? null : Buffer.concat(chunks), { status, headers: responseHeaders }));
      });
    });
    req.setTimeout(REQUEST_TIMEOUT_MS, () => req.destroy(new Error(`Blobs request timed out after ${REQUEST_TIMEOUT_MS} ms`)));
    req.on("error", reject);
    if (init.signal) {
      if (init.signal.aborted) req.destroy(new Error("Blobs request aborted"));
      else init.signal.addEventListener("abort", () => req.destroy(new Error("Blobs request aborted")), { once: true });
    }
    req.end(body);
  });
}

/** Strongly consistent Netlify Blobs store that does not depend on the patched global fetch. */
export const blobStore = (name: string) =>
  getStore({ name, consistency: "strong", fetch: nodeHttpsFetch as unknown as typeof fetch });
