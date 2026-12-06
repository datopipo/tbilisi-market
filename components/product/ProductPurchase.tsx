"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DistrictSelector } from "@/components/layout/DistrictSelector";
import { useStore } from "@/components/providers/StoreProvider";
import { BoltIcon, CartIcon, CheckIcon, HeartIcon, MinusIcon, PlusIcon, ReturnIcon, TruckIcon } from "@/components/ui/icons";
import { SAME_DAY_CUTOFF_HOUR } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { defaultVariant, unitPrice } from "@/lib/products";
import type { Product } from "@/lib/types";
import { DiscountBadge, Price } from "./Price";

/**
 * Price, variants, stock, delivery estimate, quantity and the buy buttons.
 * Shared by the quick view and the product page so both behave identically.
 */
export function ProductPurchase({ product, onDone, showBuyNow }: { product: Product; onDone?: () => void; showBuyNow?: boolean }) {
  const { lang, t, tx, district, addToCart, isWishlisted, toggleWishlist, showToast } = useStore();
  const router = useRouter();
  const [variant, setVariant] = useState(() => defaultVariant(product));
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  useEffect(() => setAdded(false), [variant, qty]);

  const price = unitPrice(product, variant);
  const oldPrice = product.oldPrice ? product.oldPrice + (price - product.price) : undefined;
  const soldOut = product.stock <= 0;
  const variantUnavailable = product.variants?.some((g) => g.options.find((o) => o.id === variant?.[g.id])?.inStock === false);
  const wished = isWishlisted(product.id);
  const name = product.name[lang];
  const sameDay = product.dispatch === "today" && district.sameDay;

  function add() {
    const n = addToCart(product.id, variant, qty);
    if (!n) { showToast({ message: tx("კალათაში უკვე არის ხელმისაწვდომი მთელი მარაგი.", "Your cart already holds all available stock.") }); return; }
    setAdded(true);
    showToast({ message: `${t.addedToCart}: ${name} × ${n}` });
  }

  function buyNow() {
    addToCart(product.id, variant, qty); // even when nothing more fits, go on to checkout with what is in the cart
    onDone?.();
    router.push("/checkout");
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Price price={price} oldPrice={oldPrice} size="lg" />
        <DiscountBadge price={price} oldPrice={oldPrice} />
      </div>

      {product.variants?.map((group) => (
        <fieldset key={group.id}>
          <legend className="mb-2 text-sm font-semibold text-ink">
            {group.name[lang]}: <span className="font-normal text-ink-2">{group.options.find((o) => o.id === variant?.[group.id])?.label[lang]}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {group.options.map((opt) => {
              const selected = variant?.[group.id] === opt.id;
              const disabled = opt.inStock === false;
              return (
                <label
                  key={opt.id}
                  className={`relative inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border px-4 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-azul ${
                    selected ? "border-ink bg-ink text-white" : "border-line bg-card text-ink hover:border-ink-3"
                  } ${disabled ? "cursor-not-allowed opacity-45 line-through" : ""}`}
                >
                  <input
                    type="radio"
                    className="sr-only"
                    name={`${product.id}-${group.id}`}
                    value={opt.id}
                    checked={selected}
                    disabled={disabled}
                    onChange={() => setVariant((v) => ({ ...(v ?? {}), [group.id]: opt.id }))}
                  />
                  {opt.swatch && <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: opt.swatch }} aria-hidden="true" />}
                  {opt.label[lang]}
                  {opt.priceDelta ? <span className="text-xs opacity-80">+{formatPrice(opt.priceDelta, lang)}</span> : null}
                  {disabled && <span className="sr-only">({t.unavailable})</span>}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="space-y-2.5 rounded-[20px] border border-line bg-card p-4 text-sm">
        <p className={`font-semibold ${soldOut ? "text-ink-3" : product.stock <= 5 ? "text-carmine" : "text-leaf"}`}>
          {soldOut ? t.outOfStock : product.stock <= 5 ? `${t.onlyLeft} ${product.stock} ${t.pcs}` : t.inStock}
        </p>
        {!soldOut && (
          <>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2">
              <TruckIcon size={18} className="shrink-0 text-ink-3" />
              <span>{t.deliverTo}</span>
              <DistrictSelector variant="inline" />
            </div>
            <p>{tx("მიტანის ვადას და ფასს შეკვეთის გაფორმებისას ნახავთ.", "See delivery options and prices at checkout.")}</p>
          </>
        )}
        <p className="flex items-center gap-2 text-ink-3">
          <ReturnIcon size={16} className="shrink-0" /> {tx("14 დღიანი უფასო დაბრუნება", "Free 14-day returns")}
          {product.warrantyMonths ? ` · ${tx("გარანტია", "Warranty")} ${product.warrantyMonths} ${tx("თვე", "months")}` : ""}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-12 items-center rounded-full border border-line bg-card" role="group" aria-label={t.quantity}>
          <button type="button" className="grid h-full w-11 place-items-center text-ink-2 hover:text-ink disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label={t.decrease}>
            <MinusIcon size={18} />
          </button>
          <output className="w-8 text-center font-semibold" aria-live="polite">{qty}</output>
          <button type="button" className="grid h-full w-11 place-items-center text-ink-2 hover:text-ink disabled:opacity-40" onClick={() => setQty((q) => Math.min(product.stock, q + 1))} disabled={qty >= product.stock || soldOut} aria-label={t.increase}>
            <PlusIcon size={18} />
          </button>
        </div>
        <button
          type="button"
          onClick={add}
          disabled={soldOut || variantUnavailable}
          className={`inline-flex h-12 min-w-[200px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 font-semibold [&>svg]:shrink-0 transition disabled:cursor-not-allowed disabled:bg-ink-3 disabled:text-white ${added ? "bg-leaf text-white" : "bg-buy text-night hover:bg-buy-600"}`}
        >
          {added ? <CheckIcon /> : <CartIcon />}
          {soldOut ? t.outOfStock : added ? t.addedToCart : t.addToCartLong}
        </button>
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-pressed={wished}
          aria-label={wished ? t.removeFromWishlist : t.addToWishlist}
          className={`grid h-12 w-12 place-items-center rounded-full border border-line bg-card transition ${wished ? "text-carmine" : "text-ink-2 hover:text-carmine"}`}
        >
          <HeartIcon filled={wished} />
        </button>
      </div>
      {showBuyNow && !soldOut && (
        <button
          type="button"
          onClick={buyNow}
          disabled={variantUnavailable}
          className="inline-flex h-12 items-center justify-center rounded-full bg-now font-semibold text-night hover:bg-now-600 disabled:opacity-50"
        >
          {tx("ახლავე ყიდვა", "Buy now")}
        </button>
      )}
    </div>
  );
}
