"use client";

import Link from "next/link";
import { useStore } from "@/components/providers/StoreProvider";
import { Overlay } from "@/components/ui/Overlay";
import { ArrowRight, CloseIcon } from "@/components/ui/icons";
import { categoryName } from "@/lib/categories";
import { getProduct, productImages } from "@/lib/products";
import { Gallery } from "./Gallery";
import { Rating } from "./Price";
import { ProductPurchase } from "./ProductPurchase";

export function QuickView() {
  const { quickViewId, openQuickView } = useStore();
  const product = quickViewId ? getProduct(quickViewId) : undefined;
  return (
    <Overlay open={Boolean(product)} onClose={() => openQuickView(null)} labelledBy="quickview-title">
      {product && <QuickViewBody key={product.id} productId={product.id} />}
    </Overlay>
  );
}

function QuickViewBody({ productId }: { productId: string }) {
  const { lang, t, openQuickView } = useStore();
  const product = getProduct(productId)!;
  const name = product.name[lang];
  const close = () => openQuickView(null);

  return (
    <div className="relative grid gap-0 md:grid-cols-2">
      <button
        type="button"
        onClick={close}
        className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/95 text-ink shadow-sm hover:bg-white"
        aria-label={t.close}
      >
        <CloseIcon />
      </button>

      <div className="bg-paper-2 p-4 md:rounded-l-3xl md:p-6">
        <Gallery images={productImages(product)} alt={name} fallbackLabel={product.brand} />
      </div>

      <div className="flex flex-col gap-4 p-5 pb-8 md:p-8">
        <div>
          <p className="text-xs font-semibold text-ink-3">
            {product.brand} · {categoryName(product.category)[lang]}
          </p>
          <h2 id="quickview-title" className="mt-1.5 pr-10 font-display text-2xl font-bold leading-tight text-ink">
            {name}
          </h2>
          {product.rating !== undefined && (
            <div className="mt-2">
              <Rating rating={product.rating} count={product.reviewCount ?? 0} />
              <p className="mt-0.5 text-[11px] text-ink-3">{t.demoRating}</p>
            </div>
          )}
          {product.madeInGeorgia && (
            <p className="mt-2 inline-flex rounded-full bg-mint-50 px-2.5 py-1 text-xs font-semibold text-leaf">{t.madeInGeorgiaLong}</p>
          )}
        </div>
        {product.description[lang] && <p className="text-sm leading-relaxed text-ink-2">{product.description[lang]}</p>}
        <ProductPurchase product={product} onDone={close} />
        <Link
          href={`/product/${product.slug}`}
          onClick={close}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-azul hover:underline"
        >
          {t.viewDetails} <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
