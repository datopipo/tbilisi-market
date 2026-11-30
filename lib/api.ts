import { PRODUCTS } from "./products";
import type { Product } from "./types";

/**
 * MOCK SERVICE LAYER
 * Simulates network latency so loading and error states are visible.
 * Replace these functions with real API calls when a backend exists.
 */

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type ProductQuery = "popular" | "deals" | "georgian" | "new";

const isDeal = (p: Product) => Boolean(p.tags?.includes("deal") && p.oldPrice);

export async function fetchProducts(query: ProductQuery, opts: { failRate?: number } = {}): Promise<Product[]> {
  await delay(450 + Math.random() * 400);
  // Append ?simulateError=1 to the URL to see the error state.
  const forceFail =
    typeof window !== "undefined" && new URLSearchParams(window.location.search).has("simulateError");
  if (forceFail || Math.random() < (opts.failRate ?? 0)) {
    throw new Error("Mock network error");
  }
  switch (query) {
    // Each homepage rail shows different products: deals first, then popular,
    // new arrivals and Made in Georgia items that are not already shown above.
    case "deals":
      return PRODUCTS.filter(isDeal);
    case "popular":
      return PRODUCTS.filter((p) => p.tags?.includes("popular") && !isDeal(p) && !p.madeInGeorgia);
    case "new":
      // Newest imports that no other rail shows yet.
      return PRODUCTS.filter((p) => p.source === "import" && !isDeal(p) && !p.madeInGeorgia);
    case "georgian":
      return PRODUCTS.filter((p) => p.madeInGeorgia && !isDeal(p));
  }
}
