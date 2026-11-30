"use client";

import { useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { CartIcon, CheckIcon, HeartIcon, TruckIcon } from "@/components/ui/icons";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { DiscountBadge, Price, Rating } from "./Price";

type Props = { product: Product; priority?: boolean; className?: string };

export function ProductCard({ product, priority, className = "" }: Props) {
  const { lang, t, addToCart, isWishlisted, toggleWishlist, openQuickView, showToast } = useStore();
  const [justAdded, setJustAdded] = useState(false);
  const name = product.name[lang];
  const wished = isWishlisted(product.id);
  const soldOut = product.stock <= 0;
  const lowStock = !soldOut && product.stock <= 5;
  const needsChoice = Boolean(product.variants?.length);

  function handleAdd() {
    if (needsChoice) {
      openQuickView(product.id);
      return;
    }
    if (!addToCart(product.id)) { showToast({ message: lang === "ka" ? "კალათაში უკვე არის ხელმისაწვდომი მთელი მარაგი." : "Your cart already holds all available stock." }); return; }
    setJustAdded(true);
    showToast({ message: `${t.addedToCart}: ${name}` });
    window.setTimeout(() => setJustAdded(false), 1600);
  }

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-line/80 bg-card shadow-card transition hover:-translate-y-0.5 hover:shadow-pop ${className}`}
      aria-label={name}
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => openQuickView(product.id)}
          className="block w-full text-left"
          aria-label={`${t.quickView}: ${name}`}
        >
          <ProductImage
            src={product.image}
            alt={name}
            fallbackLabel={product.brand}
            priority={priority}
            sizes="(min-width: 1280px) 240px, (min-width: 768px) 30vw, 46vw"
            className={`aspect-square ${soldOut ? "opacity-60 grayscale" : ""}`}
          />
        </button>
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
          <DiscountBadge price={product.price} oldPrice={product.oldPrice} />
          {product.madeInGeorgia && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 py-0.5 pl-1 pr-2 text-[11px] font-semibold text-ink shadow-sm" title={t.madeInGeorgiaLong}>
              <svg width="14" height="10" viewBox="0 0 30 20" aria-hidden="true" className="rounded-[2px] ring-1 ring-black/10">
                <rect width="30" height="20" fill="#fff" />
                <path d="M13 0h4v20h-4zM0 8h30v4H0z" fill="#e8112d" />
                <path d="M6 3.2h1.2v1.6h1.6V6H7.2v1.6H6V6H4.4V4.8H6zM22.8 3.2H24v1.6h1.6V6H24v1.6h-1.2V6h-1.6V4.8h1.6zM6 12.4h1.2V14h1.6v1.2H7.2v1.6H6v-1.6H4.4V14H6zM22.8 12.4H24V14h1.6v1.2H24v1.6h-1.2v-1.6h-1.6V14h1.6z" fill="#e8112d" />
              </svg>
              {lang === "ka" ? "ქართული" : "Georgian"}
              <span className="sr-only"> — {t.madeInGeorgiaLong}</span>
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-pressed={wished}
          aria-label={wished ? t.removeFromWishlist : t.addToWishlist}
          className={`absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center rounded-full bg-white/95 shadow-sm transition hover:scale-105 ${
            wished ? "text-carmine" : "text-ink-2 hover:text-carmine"
          }`}
        >
          <HeartIcon size={18} filled={wished} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
        <p className="text-xs font-medium text-ink-3">{product.brand}</p>
        <h3 className="text-sm font-semibold leading-snug text-ink">
          <button type="button" onClick={() => openQuickView(product.id)} className="line-clamp-2 block min-h-11 w-full text-left hover:text-azul">
            {name}
          </button>
        </h3>
        {product.rating !== undefined && <Rating rating={product.rating} count={product.reviewCount ?? 0} compact />}
        <div className="mt-auto pt-1">
          <Price price={product.price} oldPrice={product.oldPrice} />
          <p className={`mt-1 flex items-center gap-1 text-xs ${soldOut ? "text-ink-3" : lowStock ? "text-carmine" : "text-leaf"}`}>
            {soldOut ? (
              t.outOfStock
            ) : lowStock ? (
              <span>{t.onlyLeft} <span className="whitespace-nowrap">{product.stock} {t.pcs}</span></span>
            ) : (
              <>
                <TruckIcon size={14} />
                {lang==="ka"?"მიტანის პირობები შეკვეთისას":"Delivery options at checkout"}
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          disabled={soldOut}
          className={`mt-2 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-center text-[13px] font-semibold leading-tight sm:text-sm transition disabled:cursor-not-allowed disabled:bg-paper-2 disabled:text-ink-3 ${
            justAdded ? "bg-leaf text-white" : "bg-ink text-white hover:bg-azul"
          }`}
        >
          {soldOut ? null : justAdded ? <CheckIcon size={17} className="shrink-0" /> : <CartIcon size={17} className="shrink-0" />}
          {soldOut ? t.outOfStock : justAdded ? t.added : needsChoice ? t.selectOption : t.addToCart}
        </button>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-[20px] border border-line/80 bg-card" aria-hidden="true">
      <div className="skeleton aspect-square" />
      <div className="space-y-2 p-4">
        <div className="skeleton h-3 w-16 rounded" />
        <div className="skeleton h-4 w-full rounded" />
        <div className="skeleton h-4 w-2/3 rounded" />
        <div className="skeleton h-5 w-20 rounded" />
        <div className="skeleton mt-2 h-10 w-full rounded-full" />
      </div>
    </div>
  );
}
