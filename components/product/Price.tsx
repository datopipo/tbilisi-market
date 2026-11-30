"use client";

import { useStore } from "@/components/providers/StoreProvider";
import { discountPercent, formatPrice, pluralReviews } from "@/lib/format";
import { StarIcon } from "@/components/ui/icons";

export function Price({ price, oldPrice, size = "md" }: { price: number; oldPrice?: number; size?: "sm" | "md" | "lg" }) {
  const { lang } = useStore();
  const pct = discountPercent(price, oldPrice);
  const main = size === "lg" ? "text-3xl" : size === "md" ? "text-lg" : "text-base";
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={`${main} font-bold tracking-tight ${pct ? "text-carmine" : "text-ink"}`}>{formatPrice(price, lang)}</span>
      {pct > 0 && oldPrice && (
        <>
          <span className="text-sm text-ink-3 line-through">
            <span className="sr-only">{lang === "ka" ? "ძველი ფასი" : "Was"} </span>
            {formatPrice(oldPrice, lang)}
          </span>
        </>
      )}
    </div>
  );
}

export function DiscountBadge({ price, oldPrice, className = "" }: { price: number; oldPrice?: number; className?: string }) {
  const pct = discountPercent(price, oldPrice);
  if (!pct) return null;
  return (
    <span className={`inline-flex items-center rounded-full bg-carmine px-2 py-0.5 text-xs font-bold text-white ${className}`}>
      −{pct}%
    </span>
  );
}

export function Rating({ rating, count, compact }: { rating: number; count: number; compact?: boolean }) {
  const { lang, t } = useStore();
  return (
    <div className="flex items-center gap-1.5 text-sm" title={t.demoRating}>
      <span className="sr-only">
        {t.ratingOutOf}: {rating}. {pluralReviews(count, lang)}. {t.demoRating}.
      </span>
      <span className="flex shrink-0 text-star" aria-hidden="true">
        {compact ? (
          <StarIcon size={14} />
        ) : (
          [1, 2, 3, 4, 5].map((i) => (
            <StarIcon key={i} size={15} filled={rating >= i - 0.25} className={rating >= i - 0.25 ? "" : "text-line"} />
          ))
        )}
      </span>
      <span className="whitespace-nowrap text-ink-3" aria-hidden="true">
        {compact ? <span className="font-semibold text-ink">{rating.toFixed(1)}</span> : rating.toFixed(1)} ({count})
      </span>
    </div>
  );
}
