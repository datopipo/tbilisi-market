import { NextResponse } from "next/server";
import { readCatalog } from "@/lib/admin/catalog-store";
import { committedStock } from "@/lib/commerce/inventory";
import { enabled } from "@/lib/commerce/auth";
import { readCommerce } from "@/lib/commerce/store";
import type { CatalogPatch } from "@/lib/products";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public live catalog: prices, names and available stock (catalog stock minus quantities held
 * by open orders), the same figures checkout validates against. Briefly cached at the CDN.
 */
export async function GET() {
  try {
    const [catalog, commerce] = await Promise.allSettled([readCatalog(), enabled() ? readCommerce() : Promise.resolve(null)]);
    if (catalog.status === "rejected") throw catalog.reason;
    const held = commerce.status === "fulfilled" && commerce.value ? committedStock(commerce.value.data) : new Map<string, number>();
    const products: CatalogPatch[] = catalog.value.document.products.map(p => ({
      id: p.id, name: p.name, brand: p.brand, category: p.category, price: p.price, oldPrice: p.oldPrice ?? null, tags: p.tags,
      stock: Math.max(0, p.stock - (held.get(p.id) ?? 0)),
    }));
    return NextResponse.json({ products, updatedAt: catalog.value.document.updatedAt }, {
      headers: { "Cache-Control": "public, max-age=0, s-maxage=30, stale-while-revalidate=120" },
    });
  } catch {
    return NextResponse.json({ error: "Catalog unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
