"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard } from "@/components/product/ProductCard";
import { SearchIcon } from "@/components/ui/icons";
import { POPULAR_SEARCHES } from "@/lib/i18n";
import { searchProducts } from "@/lib/products";

/** Minimal results grid. Full filters and sorting arrive with the listings page. */
export function SearchResults() {
  const { t, lang } = useStore();
  const q = useSearchParams().get("q") ?? "";
  const results = useMemo(() => searchProducts(q), [q]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <nav aria-label="breadcrumb" className="text-sm text-ink-3">
        <Link href="/" className="hover:text-ink">{t.home}</Link> / <span className="text-ink-2">{t.searchLabel}</span>
      </nav>
      <h1 className="mt-3 font-display text-2xl font-semibold sm:text-3xl">
        {t.searchResultsFor} <span className="text-azul">„{q}“</span>
      </h1>
      <p className="mt-1 text-sm text-ink-3" aria-live="polite">
        {results.length} {t.searchResultsCount}
      </p>

      {results.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-3xl border border-dashed border-line bg-card px-6 py-14 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-paper-2 text-ink-3"><SearchIcon size={28} /></span>
          <p className="font-display text-xl font-semibold">{t.searchNoResults}</p>
          <p className="text-sm text-ink-3">{t.searchTryAnother}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {POPULAR_SEARCHES[lang].map((s) => (
              <Link key={s} href={`/search?q=${encodeURIComponent(s)}`} className="rounded-full border border-line px-3.5 py-1.5 text-sm text-ink-2 hover:border-azul hover:text-azul">
                {s}
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {results.map((p) => (
            <li key={p.id}><ProductCard product={p} /></li>
          ))}
        </ul>
      )}
    </div>
  );
}
