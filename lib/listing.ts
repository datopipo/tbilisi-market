import { PRODUCTS } from "./products";
import { searchProducts } from "./products";
import { isUnder } from "./taxonomy";
import type { Product } from "./types";

export type Collection = "deals" | "popular" | "new" | "georgian";
export type SortKey = "popular" | "price-asc" | "price-desc" | "discount" | "rating" | "new";
export const SORTS: SortKey[] = ["popular", "price-asc", "price-desc", "discount", "rating", "new"];

export type Filters = {
  sub?: string; // narrower category id
  brands: string[];
  min?: number;
  max?: number;
  inStock: boolean;
  rating?: number; // minimum rating
  georgian: boolean;
  sale: boolean;
  sort: SortKey;
};

const isDeal = (p: Product) => Boolean(p.oldPrice && p.oldPrice > p.price);

/** The base set for a listing, before filters. */
export function baseProducts(scope: { category?: string; collection?: Collection; query?: string }): Product[] {
  if (scope.query !== undefined) return scope.query.trim() ? searchProducts(scope.query) : [];
  if (scope.category) return PRODUCTS.filter((p) => isUnder(p.category, scope.category!));
  switch (scope.collection) {
    case "deals": return PRODUCTS.filter(isDeal);
    case "popular": return PRODUCTS.filter((p) => p.tags?.includes("popular"));
    case "new": return PRODUCTS.filter((p) => p.source === "import" || p.tags?.includes("new"));
    case "georgian": return PRODUCTS.filter((p) => p.madeInGeorgia);
    default: return PRODUCTS;
  }
}

export function applyFilters(list: Product[], f: Filters): Product[] {
  const out = list.filter(
    (p) =>
      (!f.sub || isUnder(p.category, f.sub)) &&
      (!f.brands.length || f.brands.includes(p.brand)) &&
      (f.min === undefined || p.price >= f.min) &&
      (f.max === undefined || p.price <= f.max) &&
      (!f.inStock || p.stock > 0) &&
      (!f.rating || (p.rating ?? 0) >= f.rating) &&
      (!f.georgian || p.madeInGeorgia) &&
      (!f.sale || isDeal(p)),
  );
  const pct = (p: Product) => (p.oldPrice ? (p.oldPrice - p.price) / p.oldPrice : 0);
  const order = new Map(list.map((p, i) => [p.id, i]));
  const score = (p: Product) => (p.tags?.includes("popular") ? 2 : 0) + (p.reviewCount ?? 0) / 100 + (p.rating ?? 0) / 10;
  const sorters: Record<SortKey, (a: Product, b: Product) => number> = {
    popular: (a, b) => score(b) - score(a) || order.get(a.id)! - order.get(b.id)!,
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    discount: (a, b) => pct(b) - pct(a),
    rating: (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0),
    new: (a, b) => Number(b.source === "import") - Number(a.source === "import") || order.get(b.id)! - order.get(a.id)!,
  };
  // Out-of-stock items always sink to the end.
  return out.sort((a, b) => Number(a.stock <= 0) - Number(b.stock <= 0) || sorters[f.sort](a, b));
}

export function parseFilters(sp: URLSearchParams): Filters {
  const num = (k: string) => (sp.get(k) && !Number.isNaN(Number(sp.get(k))) ? Number(sp.get(k)) : undefined);
  const sort = sp.get("sort") as SortKey;
  return {
    sub: sp.get("sub") || undefined,
    brands: (sp.get("brand") ?? "").split(",").filter(Boolean),
    min: num("min"),
    max: num("max"),
    inStock: sp.get("stock") === "1",
    rating: num("rating"),
    georgian: sp.get("geo") === "1",
    sale: sp.get("sale") === "1",
    sort: SORTS.includes(sort) ? sort : "popular",
  };
}

export function filtersToQuery(f: Filters, keep: Record<string, string | undefined> = {}): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(keep)) if (v) sp.set(k, v);
  if (f.sub) sp.set("sub", f.sub);
  if (f.brands.length) sp.set("brand", f.brands.join(","));
  if (f.min !== undefined) sp.set("min", String(f.min));
  if (f.max !== undefined) sp.set("max", String(f.max));
  if (f.inStock) sp.set("stock", "1");
  if (f.rating) sp.set("rating", String(f.rating));
  if (f.georgian) sp.set("geo", "1");
  if (f.sale) sp.set("sale", "1");
  if (f.sort !== "popular") sp.set("sort", f.sort);
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export function activeFilterCount(f: Filters): number {
  return (f.sub ? 1 : 0) + f.brands.length + (f.min !== undefined || f.max !== undefined ? 1 : 0) + Number(f.inStock) + (f.rating ? 1 : 0) + Number(f.georgian) + Number(f.sale);
}
