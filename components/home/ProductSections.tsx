"use client";

import Link from "next/link";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard, ProductCardSkeleton } from "@/components/product/ProductCard";
import { ProductImage } from "@/components/product/ProductImage";
import { unsplash } from "@/lib/categories";
import { getProduct } from "@/lib/products";
import type { Product } from "@/lib/types";
import { ProductRail } from "./ProductRail";
import { Section } from "./Section";
import { useProducts } from "./useProducts";

/** The landing page only promotes things people can buy right now. */
export function inStock(products: Product[]) {
  return products.filter((p) => p.stock > 0);
}

/** Hides the last cards that would sit alone on a row: 2 columns on phones, 3 on tablets, 5 on desktop. */
function gridHide(i: number, n: number) {
  const cls: string[] = [];
  if (i >= n - (n % 2)) cls.push("max-sm:hidden");
  if (i >= n - (n % 3)) cls.push("sm:max-lg:hidden");
  if (n >= 5 && i >= n - (n % 5)) cls.push("lg:hidden");
  return cls.join(" ") || undefined;
}

export function PopularProducts() {
  const { t } = useStore();
  const { state, retry } = useProducts("popular");
  const popular = state.status === "ready" ? inStock(state.products).slice(0, 10) : [];
  return (
    <Section id="popular" title={t.popularProducts} subtitle={t.popularSub} demoNote={t.demoRatingsNote} href="/popular" linkLabel={t.viewAll}>
      {state.status === "error" ? (
        <ProductRail label={t.popularProducts} error onRetry={retry} />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5" aria-busy={state.status === "loading"} aria-label={t.popularProducts}>
          {state.status === "loading"
            ? Array.from({ length: 10 }).map((_, i) => (
                <li key={i}>
                  <ProductCardSkeleton />
                </li>
              ))
            : popular.map((p, i) => (
                <li key={p.id} className={gridHide(i, popular.length)}>
                  <ProductCard product={p} />
                </li>
              ))}
        </ul>
      )}
    </Section>
  );
}

export function LocalPicks() {
  const { t } = useStore();
  const { state, retry } = useProducts("georgian");
  if (state.status === "ready" && inStock(state.products).length < 3) return null;
  return (
    <Section id="georgian" title={t.localPicks} subtitle={t.localPicksSub} href="/georgian" linkLabel={t.viewAll}>
      <ProductRail
        label={t.localPicks}
        loading={state.status === "loading"}
        error={state.status === "error"}
        onRetry={retry}
        products={state.status === "ready" ? inStock(state.products) : undefined}
      />
    </Section>
  );
}

export function NewArrivals() {
  const { t } = useStore();
  const { state, retry } = useProducts("new");
  if (state.status === "ready" && inStock(state.products).length === 0) return null;
  return (
    <Section id="new" title={t.newArrivals} subtitle={t.newArrivalsSub} href="/new" linkLabel={t.viewAll}>
      <ProductRail
        label={t.newArrivals}
        loading={state.status === "loading"}
        error={state.status === "error"}
        onRetry={retry}
        products={state.status === "ready" ? state.products : undefined}
      />
    </Section>
  );
}

export function RecentlyViewed() {
  const { t, recent, clearRecent, hydrated } = useStore();
  const products = recent.map(getProduct).filter((p): p is Product => Boolean(p));
  // New visitors have nothing here yet, so the section only appears once they've looked at something.
  if (!hydrated || products.length === 0) return null;

  return (
    <Section
      id="recent"
      title={t.recentlyViewed}
      subtitle={t.recentlyViewedSub}
      aside={
        products.length > 0 ? (
          <button type="button" onClick={clearRecent} className="-my-2 min-h-11 text-sm font-medium text-ink-3 underline-offset-2 hover:text-ink hover:underline">
            {t.clearHistory}
          </button>
        ) : null
      }
    >
      <ProductRail label={t.recentlyViewed} products={products} />
    </Section>
  );
}

/** Two editorial promo tiles between product sections. */
export function PromoPair() {
  const { lang } = useStore();
  const tiles = [
    {
      href: "/category/beauty-care",
      image: unsplash("1556228578-8c89e6adf883", 1000),
      title: lang === "ka" ? "კანის მოვლა ცივი დღეებისთვის, 20%‑მდე ფასდაკლებით" : "Skincare for cold days, up to 20% off",
      cta: lang === "ka" ? "კანის მოვლის ნახვა" : "Shop skincare",
      tone: "bg-rose",
    },
    {
      href: "/category/kids",
      image: unsplash("1587654780291-39c9404d746b", 1000),
      title: lang === "ka" ? "საახალწლო სათამაშოები, რომლებიც ბავშვებს გაახარებს" : "New Year toys that kids will love",
      cta: lang === "ka" ? "სათამაშოების ნახვა" : "Shop toys",
      tone: "bg-ochre-50",
    },
  ];
  return (
    <div className="mx-auto mt-10 grid max-w-7xl gap-4 px-4 sm:mt-16 sm:px-6 md:grid-cols-2">
      {tiles.map((tile) => (
        <Link key={tile.href} href={tile.href} className={`group grid grid-cols-1 overflow-hidden rounded-[28px] min-[480px]:grid-cols-[1fr_40%] ${tile.tone}`}>
          <div className="flex flex-col justify-center p-6 sm:p-8">
            <p className="font-[family-name:var(--font-serif-ge)] text-xl font-bold leading-snug text-plum sm:text-2xl">{tile.title}</p>
            <span className="mt-4 text-sm font-semibold text-plum underline decoration-1 underline-offset-4 group-hover:decoration-2">{tile.cta}</span>
          </div>
          <div className="hidden pr-4 pt-4 min-[480px]:block"><ProductImage src={tile.image} alt="" fallbackLabel=" " sizes="(min-width: 768px) 22vw, 42vw" className="h-full min-h-[200px] rounded-t-full" imgClassName="duration-700 group-hover:scale-105" /></div>
        </Link>
      ))}
    </div>
  );
}
