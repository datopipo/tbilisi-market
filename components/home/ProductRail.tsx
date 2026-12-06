"use client";

import { useRef } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard, ProductCardSkeleton } from "@/components/product/ProductCard";
import { AlertIcon, ChevronLeft, ChevronRight } from "@/components/ui/icons";
import type { Product } from "@/lib/types";

type Props = {
  products?: Product[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  label: string;
};

/** Horizontally scrolling product row with scroll buttons and loading / error states. */
export function ProductRail({ products, loading, error, onRetry, label }: Props) {
  const { t, lang } = useStore();
  const scroller = useRef<HTMLUListElement>(null);

  const scrollBy = (dir: 1 | -1) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  if (error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-carmine/40 bg-rose-50/60 px-6 py-10 text-center">
        <AlertIcon size={28} className="text-carmine" />
        <p className="font-semibold text-ink">{t.loadError}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="rounded-full bg-buy px-5 py-2.5 text-sm font-semibold text-night hover:bg-buy-600">
            {t.retry}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <ul
        ref={scroller}
        aria-label={label}
        aria-busy={loading}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:gap-4 sm:px-6"
      >
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[calc((100%-4rem)/5)]">
                <ProductCardSkeleton />
              </li>
            ))
          : products?.map((p, i) => (
              <li key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[calc((100%-4rem)/5)]">
                <ProductCard product={p} priority={i < 2} />
              </li>
            ))}
      </ul>
      {!loading && (products?.length ?? 0) > 5 && (
        <>
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            className="absolute -left-4 top-[38%] hidden h-11 w-11 place-items-center rounded-full border border-line bg-card shadow-card hover:bg-paper lg:grid"
            aria-label={lang === "ka" ? "წინა პროდუქტები" : "Previous products"}
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            className="absolute -right-4 top-[38%] hidden h-11 w-11 place-items-center rounded-full border border-line bg-card shadow-card hover:bg-paper lg:grid"
            aria-label={lang === "ka" ? "შემდეგი პროდუქტები" : "Next products"}
          >
            <ChevronRight />
          </button>
        </>
      )}
    </div>
  );
}
