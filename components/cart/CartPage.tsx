"use client";

import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ProductRail } from "@/components/home/ProductRail";
import { Section } from "@/components/home/Section";
import { DistrictSelector } from "@/components/layout/DistrictSelector";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductImage } from "@/components/product/ProductImage";
import { CartIcon, MinusIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { formatPrice } from "@/lib/format";
import { getProduct, PRODUCTS, unitPrice } from "@/lib/products";
import { OrderSummary, PromoCodeField } from "./OrderSummary";

export function CartPage() {
  const { cart, hydrated, lang, t, tx, setQuantity, removeFromCart, cartCount } = useStore();
  const inCart = new Set(cart.map((i) => i.productId));
  const suggestions = PRODUCTS.filter((p) => p.tags?.includes("popular") && !inCart.has(p.id) && p.stock > 0).slice(0, 10);

  return (
    <>
    <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-8">
      <Breadcrumbs items={[{ label: t.cart }]} />
      <h1 className="mt-3 font-display text-[26px] font-bold tracking-tight sm:text-4xl">
        {t.cartTitle} {hydrated && cartCount > 0 && <span className="font-sans text-lg font-normal text-ink-3">({cartCount} {t.items})</span>}
      </h1>

      {!hydrated ? (
        <div className="skeleton mt-6 h-64 rounded-[28px]" aria-hidden="true" />
      ) : cart.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-[28px] border border-dashed border-line bg-card px-6 py-14 text-center">
          <span className="grid h-20 w-20 place-items-center rounded-full bg-rose-50 text-rose-700"><CartIcon size={34} /></span>
          <p className="font-display text-xl font-bold">{t.cartEmptyTitle}</p>
          <p className="text-sm text-ink-3">{tx("დაამატე პროდუქტები და შეკვეთა რამდენიმე წუთში გააფორმე.", "Add products and check out in a couple of minutes.")}</p>
          <Link href="/" className="mt-1 inline-flex min-h-12 items-center rounded-full bg-buy px-6 font-semibold text-night hover:bg-buy-600">{t.continueShopping}</Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <div className="min-w-0 space-y-4">

            <ul className="divide-y divide-line rounded-[28px] border border-line bg-card px-4 sm:px-6">
              {cart.map((item) => {
                const product = getProduct(item.productId);
                if (!product) return null;
                const variantText = product.variants?.map((g) => g.options.find((o) => o.id === item.variant?.[g.id])?.label[lang]).filter(Boolean).join(" · ");
                const price = unitPrice(product, item.variant);
                return (
                  <li key={item.key} className="flex gap-3 py-5 sm:gap-4">
                    <Link href={`/product/${product.slug}`} className="shrink-0" tabIndex={-1} aria-hidden="true">
                      <ProductImage src={product.image} alt="" fallbackLabel=" " sizes="112px" className="h-20 w-20 rounded-2xl sm:h-28 sm:w-28" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-xs text-ink-3">{product.brand}</p>
                        <Link href={`/product/${product.slug}`} className="line-clamp-2 inline-block py-2.5 font-semibold leading-snug text-ink hover:text-azul">{product.name[lang]}</Link>
                        {variantText && <p className="mt-0.5 text-sm text-ink-3">{variantText}</p>}
                        <p className="mt-1 text-sm text-ink-2">{formatPrice(price, lang)} {tx("ცალი", "each")}</p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:flex-col sm:items-end">
                        <span className="font-bold text-ink">{formatPrice(price * item.quantity, lang)}</span>
                        <div className="flex items-center gap-2">
                          <div className="flex h-12 items-center rounded-full border border-line bg-card" role="group" aria-label={`${t.quantity}: ${product.name[lang]}`}>
                            <button type="button" className="grid h-full w-11 place-items-center text-ink-2 hover:text-ink" onClick={() => setQuantity(item.key, item.quantity - 1)} aria-label={t.decrease}><MinusIcon size={16} /></button>
                            <span className="w-7 text-center text-sm font-semibold" aria-live="polite">{item.quantity}</span>
                            <button type="button" className="grid h-full w-11 place-items-center text-ink-2 hover:text-ink disabled:opacity-40" onClick={() => setQuantity(item.key, item.quantity + 1)} disabled={item.quantity >= product.stock} aria-label={t.increase}><PlusIcon size={16} /></button>
                          </div>
                          <button type="button" onClick={() => removeFromCart(item.key)} className="grid h-11 w-11 place-items-center rounded-full text-ink-3 hover:bg-rose-50 hover:text-carmine" aria-label={`${t.remove}: ${product.name[lang]}`}>
                            <TrashIcon size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <aside className="min-w-0 space-y-4 lg:sticky lg:top-40">
            <OrderSummary>
              <div className="flex flex-wrap items-center gap-2 text-sm text-ink-2">{t.deliverTo}: <DistrictSelector variant="inline" /></div>
              <PromoCodeField />
              <Link href="/checkout" className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-buy px-6 font-semibold text-night hover:bg-buy-600">{t.checkout}</Link>
              <Link href="/" className="inline-flex min-h-11 w-full items-center justify-center text-sm font-semibold text-azul hover:underline">{t.continueShopping}</Link>
            </OrderSummary>
          </aside>
        </div>
      )}
    </div>
      {hydrated && suggestions.length > 0 && (
        <Section id="cart-suggest" title={tx("შეიძლება მოგეწონოს", "You might also like")}>
          <ProductRail label={tx("შეიძლება მოგეწონოს", "You might also like")} products={suggestions} />
        </Section>
      )}
    </>
  );
}
