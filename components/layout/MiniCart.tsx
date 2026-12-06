"use client";

import Link from "next/link";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductImage } from "@/components/product/ProductImage";
import { Overlay } from "@/components/ui/Overlay";
import { CartIcon, CloseIcon, MinusIcon, PinIcon, PlusIcon, TrashIcon, TruckIcon } from "@/components/ui/icons";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { getProduct, unitPrice } from "@/lib/products";

export function MiniCart() {
  const { cartOpen, setCartOpen, cart, cartCount, subtotal, shipping, discount, total, promo, district, lang, t, tx, setQuantity, removeFromCart } = useStore();
  const close = () => setCartOpen(false);
  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);

  return (
    <Overlay open={cartOpen} onClose={close} labelledBy="minicart-title" variant="drawer-right">
      <header className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 id="minicart-title" className="font-display text-xl font-semibold">
          {t.cartTitle} {cartCount > 0 && <span className="font-sans text-base font-normal text-ink-3">({cartCount} {t.items})</span>}
        </h2>
        <button type="button" onClick={close} className="grid h-10 w-10 place-items-center rounded-full hover:bg-paper-2" aria-label={t.close}>
          <CloseIcon />
        </button>
      </header>

      {cart.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
          <div className="grid h-20 w-20 place-items-center rounded-full bg-rose-50 text-rose-700">
            <CartIcon size={34} />
          </div>
          <p className="font-display text-lg font-semibold">{t.cartEmptyTitle}</p>
          <p className="text-sm text-ink-2">{t.cartEmptyText}</p>
          <button type="button" onClick={close} className="mt-2 rounded-full bg-buy px-5 py-3 text-sm font-semibold text-night hover:bg-buy-600">
            {t.continueShopping}
          </button>
        </div>
      ) : (
        <>
          <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
            {cart.map((item) => {
              const product = getProduct(item.productId);
              if (!product) return null;
              const variantText = product.variants
                ?.map((g) => g.options.find((o) => o.id === item.variant?.[g.id])?.label[lang])
                .filter(Boolean)
                .join(" · ");
              const price = unitPrice(product, item.variant);
              return (
                <li key={item.key} className="flex gap-3 py-4">
                  <ProductImage src={product.image} alt="" sizes="80px" className="h-20 w-20 shrink-0 rounded-xl" fallbackLabel=" " />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="line-clamp-2 text-sm font-semibold leading-snug">{product.name[lang]}</p>
                    {variantText && <p className="mt-0.5 text-xs text-ink-3">{variantText}</p>}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <div className="flex h-9 items-center rounded-lg border border-line bg-card" role="group" aria-label={`${t.quantity}: ${product.name[lang]}`}>
                        <button type="button" className="grid h-full w-8 place-items-center text-ink-2 hover:text-ink" onClick={() => setQuantity(item.key, item.quantity - 1)} aria-label={t.decrease}>
                          <MinusIcon size={15} />
                        </button>
                        <span className="w-7 text-center text-sm font-semibold" aria-live="polite">{item.quantity}</span>
                        <button
                          type="button"
                          className="grid h-full w-8 place-items-center text-ink-2 hover:text-ink disabled:opacity-40"
                          onClick={() => setQuantity(item.key, item.quantity + 1)}
                          disabled={item.quantity >= product.stock}
                          aria-label={t.increase}
                        >
                          <PlusIcon size={15} />
                        </button>
                      </div>
                      <span className="text-sm font-bold">{formatPrice(price * item.quantity, lang)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.key)}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-3 hover:bg-rose-50 hover:text-carmine"
                    aria-label={`${t.remove}: ${product.name[lang]}`}
                  >
                    <TrashIcon size={17} />
                  </button>
                </li>
              );
            })}
          </ul>

          <footer className="space-y-2 border-t border-line bg-card px-5 py-4 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-2">{t.subtotal}</span>
              <span className="font-semibold">{formatPrice(subtotal, lang)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-leaf">
                <span>{tx("ფასდაკლება", "Discount")} ({promo?.code})</span>
                <span className="font-semibold">−{formatPrice(discount, lang)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="flex items-center gap-1 text-ink-2">
                {t.delivery} <PinIcon size={13} /> {district.name[lang]}
              </span>
              <span className={`font-semibold ${shipping === 0 ? "text-leaf" : ""}`}>{shipping === 0 ? t.free : formatPrice(shipping, lang)}</span>
            </div>
            <div className="flex justify-between border-t border-line pt-2 text-base">
              <span className="font-semibold">{t.total}</span>
              <span className="font-bold">{formatPrice(total, lang)}</span>
            </div>
            <div className="grid grid-cols-1 gap-2 pt-2 min-[400px]:grid-cols-2">
              <Link href="/cart" onClick={close} className="order-2 inline-flex min-h-12 items-center justify-center rounded-full border border-ink px-4 py-2 text-center text-sm font-semibold leading-tight hover:bg-paper-2 min-[400px]:order-1">
                {t.viewCart}
              </Link>
              <Link href="/checkout" onClick={close} className="order-1 inline-flex min-h-12 items-center justify-center rounded-full bg-buy px-4 py-2 text-center text-sm font-semibold leading-tight text-night hover:bg-buy-600 min-[400px]:order-2">
                {t.checkout}
              </Link>
            </div>
          </footer>
        </>
      )}
    </Overlay>
  );
}
