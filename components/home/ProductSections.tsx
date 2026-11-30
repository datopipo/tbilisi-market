"use client";

import Link from "next/link";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard, ProductCardSkeleton } from "@/components/product/ProductCard";
import { ProductImage } from "@/components/product/ProductImage";
import { ArrowRight, EyeIcon } from "@/components/ui/icons";
import { unsplash } from "@/lib/categories";
import { getProduct } from "@/lib/products";
import type { Product } from "@/lib/types";
import { ProductRail } from "./ProductRail";
import { Section } from "./Section";
import { useProducts } from "./useProducts";

export function PopularProducts() {
  const { t } = useStore();
  const { state, retry } = useProducts("popular");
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
            : state.products.slice(0, 10).map((p) => (
                <li key={p.id}>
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
  if (state.status === "ready" && state.products.length < 3) return null;
  return (
    <Section id="georgian" title={t.localPicks} subtitle={t.localPicksSub} href="/georgian" linkLabel={t.viewAll}>
      <ProductRail
        label={t.localPicks}
        loading={state.status === "loading"}
        error={state.status === "error"}
        onRetry={retry}
        products={state.status === "ready" ? state.products : undefined}
      />
    </Section>
  );
}

export function NewArrivals() {
  const { t } = useStore();
  const { state, retry } = useProducts("new");
  if (state.status === "ready" && state.products.length === 0) return null;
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
      {!hydrated ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6" aria-hidden="true">
          {Array.from({ length: 2 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-card/60 px-6 py-10 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-paper-2 text-ink-3">
            <EyeIcon size={26} />
          </span>
          <p className="font-semibold text-ink">{t.recentlyEmptyTitle}</p>
          <p className="max-w-sm text-sm text-ink-3">{t.recentlyEmptyText}</p>
        </div>
      ) : (
        <ProductRail label={t.recentlyViewed} products={products} />
      )}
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
      eyebrow: lang === "ka" ? "ზამთრის მოვლა" : "Winter care",
      title: lang === "ka" ? "კანის მოვლა ცივი დღეებისთვის — 20%‑მდე ფასდაკლება" : "Skincare for cold days — up to 20% off",
      tone: "bg-rose",
    },
    {
      href: "/category/kids",
      image: unsplash("1587654780291-39c9404d746b", 1000),
      eyebrow: lang === "ka" ? "საახალწლო საჩუქრები" : "New Year gifts",
      title: lang === "ka" ? "სათამაშოები, რომლებიც ბავშვებს გაახარებს" : "Toys that kids will love",
      tone: "bg-ochre",
    },
  ];
  return (
    <div className="mx-auto mt-12 grid max-w-7xl gap-4 px-4 sm:mt-16 sm:px-6 md:grid-cols-2">
      {tiles.map((tile) => (
        <Link key={tile.href} href={tile.href} className={`group grid grid-cols-[1fr_40%] overflow-hidden rounded-[28px] ${tile.tone}`}>
          <div className="flex flex-col justify-center p-6 sm:p-8">
            <p className="text-sm font-semibold text-ink-2">{tile.eyebrow}</p>
            <p className="mt-2 font-display text-xl font-semibold leading-snug text-ink sm:text-2xl">{tile.title}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-ink group-hover:underline">
              {lang === "ka" ? "ნახვა" : "Shop now"} <ArrowRight size={16} />
            </span>
          </div>
          <div className="pr-4 pt-4"><ProductImage src={tile.image} alt="" fallbackLabel=" " sizes="(min-width: 768px) 22vw, 42vw" className="h-full min-h-[200px] rounded-t-full" imgClassName="duration-700 group-hover:scale-105" /></div>
        </Link>
      ))}
    </div>
  );
}
