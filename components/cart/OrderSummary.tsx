"use client";

import { useState, type ReactNode } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { CheckIcon, CloseIcon, PinIcon, TruckIcon } from "@/components/ui/icons";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { checkPromo } from "@/lib/promo";

export function PromoCodeField() {
  const { promo, promoBlocked, setPromoCode, subtotal, lang, tx } = useStore();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (promoBlocked)
    return (
      <div role="status" className="flex items-center justify-between gap-3 rounded-2xl bg-ochre-50 px-4 py-3 text-sm text-ochre-700">
        <span>
          <strong className="font-semibold">{promoBlocked.code}</strong> · {promoBlocked.minSubtotal
            ? tx(`მოქმედებს ${promoBlocked.minSubtotal} ₾-დან. დაამატეთ ${formatPrice(Math.max(0, promoBlocked.minSubtotal - subtotal), lang)}.`, `Applies from ₾${promoBlocked.minSubtotal}. Add ${formatPrice(Math.max(0, promoBlocked.minSubtotal - subtotal), lang)} more.`)
            : tx("ამ კალათაზე არ მოქმედებს.", "Doesn't apply to this cart.")}
        </span>
        <button type="button" onClick={() => setPromoCode(null)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ochre-700 hover:bg-white" aria-label={tx("პრომოკოდის მოხსნა", "Remove promo code")}>
          <CloseIcon size={16} />
        </button>
      </div>
    );

  if (promo)
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-mint-50 px-4 py-3 text-sm">
        <span className="flex items-center gap-2 text-leaf">
          <CheckIcon size={16} />
          <span><strong className="font-semibold">{promo.code}</strong> · {promo.label[lang]}</span>
        </span>
        <button type="button" onClick={() => setPromoCode(null)} className="grid h-11 w-11 place-items-center rounded-full text-ink-3 hover:bg-white hover:text-ink" aria-label={tx("პრომოკოდის მოხსნა", "Remove promo code")}>
          <CloseIcon size={16} />
        </button>
      </div>
    );

  // Not a <form>: this box also sits inside the checkout form, and forms can't nest.
  function apply() {
    if (!code.trim()) return setError(tx("შეიყვანე პრომოკოდი", "Enter a promo code"));
    const res = checkPromo(code, subtotal);
    if (res.ok) { setPromoCode(res.promo.code); setCode(""); setError(null); }
    else setError(res.reason === "minimum" ? tx(`ეს კოდი მოქმედებს ${res.minSubtotal} ₾-დან`, `This code needs an order of ₾${res.minSubtotal} or more`) : tx("პრომოკოდი ვერ მოიძებნა", "That promo code doesn't exist"));
  }

  return (
    <div role="group" aria-labelledby="promo-label">
      <label id="promo-label" htmlFor="promo" className="text-sm font-semibold text-ink">{tx("პრომოკოდი", "Promo code")}</label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="promo"
          value={code}
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(null); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } }}
          placeholder="TBILISI10"
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby="promo-msg"
          className="h-12 min-w-0 flex-1 rounded-full border border-line bg-card px-4 text-sm uppercase text-ink placeholder:normal-case placeholder:text-ink-3 focus:border-azul focus:outline-none aria-[invalid=true]:border-carmine"
        />
        <button type="button" onClick={apply} className="h-12 rounded-full border-[1.5px] border-ink px-5 text-sm font-semibold text-ink hover:bg-paper-2">{tx("გამოყენება", "Apply")}</button>
      </div>
      <p id="promo-msg" role="status" className="mt-1.5 min-h-5 text-xs text-carmine">{error}</p>
      <p className="text-xs text-ink-3">{tx("სადემო კოდები: TBILISI10, ALFAMA20, FREESHIP", "Demo codes: TBILISI10, ALFAMA20, FREESHIP")}</p>
    </div>
  );
}

/** Subtotal, discount, delivery and total for the current cart. */
export function OrderSummary({ children, title }: { children?: ReactNode; title?: string }) {
  const { subtotal, discount, shipping, total, district, cartCount, lang, t, tx } = useStore();
  return (
    <div className="rounded-[28px] border border-line bg-card p-5 sm:p-6">
      <h2 className="font-display text-xl font-bold">{title ?? tx("შეკვეთის ჯამი", "Order summary")}</h2>
      <dl className="mt-4 space-y-2.5 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-ink-2">{t.subtotal} ({cartCount} {t.items})</dt>
          <dd className="font-semibold">{formatPrice(subtotal, lang)}</dd>
        </div>
        {discount > 0 && (
          <div className="flex justify-between gap-4 text-leaf">
            <dt>{tx("ფასდაკლება", "Discount")}</dt>
            <dd className="font-semibold">−{formatPrice(discount, lang)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <dt className="flex items-center gap-1 text-ink-2">{t.delivery} <PinIcon size={13} /> {district.name[lang]}</dt>
          <dd className={`font-semibold ${shipping === 0 ? "text-leaf" : ""}`}>{shipping === 0 ? t.free : formatPrice(shipping, lang)}</dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-line pt-3 text-base">
          <dt className="font-bold">{t.total}</dt>
          <dd className="font-bold">{formatPrice(total, lang)}</dd>
        </div>
      </dl>
      {children && <div className="mt-5 space-y-4">{children}</div>}
    </div>
  );
}
