import { NextRequest, NextResponse } from "next/server";
import { authenticated, sameOrigin } from "@/lib/admin/auth";
import { editedProduct, readCatalog, writeCatalog } from "@/lib/admin/catalog-store";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
export async function GET(req: NextRequest) {
  if (!authenticated(req)) return NextResponse.json({ error: "Please sign in." }, { status: 401, headers });
  try { return NextResponse.json(await readCatalog(), { headers }); }
  catch { return NextResponse.json({ error: "Catalog storage is unavailable. Check the server's Netlify Blobs configuration." }, { status: 503, headers }); }
}
export async function PATCH(req: NextRequest) {
  if (!authenticated(req)) return NextResponse.json({ error: "Please sign in." }, { status: 401, headers });
  if (!sameOrigin(req)) return NextResponse.json({ error: "Invalid origin." }, { status: 403, headers });
  const raw = await req.text();
  if (raw.length > 10000) return NextResponse.json({ error: "Request too large." }, { status: 413, headers });
  let body;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400, headers }); }
  try {
    const { document, revision } = await readCatalog();
    if (body.revision !== revision) return NextResponse.json({ error: "The catalog changed in another session. Reload the catalog before editing again." }, { status: 409, headers });
    const previous = document.products.find(p => p.id === body.id);
    if (!previous) return NextResponse.json({ error: "Product not found." }, { status: 404, headers });
    let updated;
    try { updated = editedProduct(body.product, previous); }
    catch (error) { return NextResponse.json({ error: (error as Error).message }, { status: 400, headers }); }
    const next = { products: document.products.map(p => p.id === body.id ? updated : p), updatedAt: new Date().toISOString() };
    if (!await writeCatalog(next, revision)) return NextResponse.json({ error: "Another editor saved first. Reload the catalog and try again." }, { status: 409, headers });
    return NextResponse.json(await readCatalog(), { headers });
  } catch { return NextResponse.json({ error: "Save failed. Your changes have not been confirmed. Reload to check storage before retrying." }, { status: 503, headers }); }
}
