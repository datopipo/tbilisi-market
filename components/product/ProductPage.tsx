"use client";

import { useEffect } from "react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ProductRail } from "@/components/home/ProductRail";
import { Section } from "@/components/home/Section";
import { useStore } from "@/components/providers/StoreProvider";
import { StarIcon } from "@/components/ui/icons";
import { categoryName } from "@/lib/categories";
import { getProduct, productImages, relatedProducts } from "@/lib/products";
import { demoReviews } from "@/lib/reviews";
import { ancestors } from "@/lib/taxonomy";
import { Gallery } from "./Gallery";
import { Rating } from "./Price";
import { ProductPurchase } from "./ProductPurchase";

export function ProductPage({ id }: { id: string }) {
  const { lang, t, tx, addRecent } = useStore();
  const product = getProduct(id)!;
  useEffect(() => addRecent(product.id), [product.id, addRecent]);

  const name = product.name[lang];
  const chain = ancestors(product.category);
  const reviews = demoReviews(product);
  const related = relatedProducts(product);
  const specs = [
    ...(product.specs ?? []),
    ...(product.sku ? [{ label: { ka: "SKU", en: "SKU" }, value: { ka: product.sku, en: product.sku } }] : []),
    ...(product.barcode ? [{ label: { ka: "ბარკოდი", en: "Barcode" }, value: { ka: product.barcode, en: product.barcode } }] : []),
  ];
  const hasWarrantySpec = specs.some((s) => s.label.en === "Warranty");
  if (product.warrantyMonths !== undefined && !hasWarrantySpec)
    specs.push({ label: { ka: "გარანტია", en: "Warranty" }, value: { ka: `${product.warrantyMonths} თვე`, en: `${product.warrantyMonths} months` } });

  return (
    <div className="pb-4">
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-8">
        <Breadcrumbs items={[...chain.map((n) => ({ label: n.name[lang], href: `/category/${n.id}` })), { label: name }]} />

        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
          <div className="lg:sticky lg:top-40 lg:self-start">
            <Gallery images={productImages(product)} alt={name} fallbackLabel={product.brand} large />
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <div>
              <p className="text-sm font-semibold text-ink-3">
                {product.brand} · {categoryName(product.category)[lang]}
              </p>
              <h1 className="mt-1.5 font-display text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">{name}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                {product.rating !== undefined && (
                  <a href="#reviews" className="inline-flex min-h-11 items-center gap-2 hover:underline">
                    <Rating rating={product.rating} count={product.reviewCount ?? 0} />
                    <span className="text-xs text-ink-3">{t.demoRating}</span>
                  </a>
                )}
                {product.madeInGeorgia && <span className="inline-flex rounded-full bg-mint-50 px-2.5 py-1 text-xs font-semibold text-leaf">{t.madeInGeorgiaLong}</span>}
              </div>
            </div>
            <ProductPurchase product={product} showBuyNow />
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-4 sm:px-6 lg:grid-cols-2">
        <section aria-labelledby="desc-title">
          <h2 id="desc-title" className="font-display text-[22px] font-bold">{tx("აღწერა", "Description")}</h2>
          <p className="mt-3 max-w-prose leading-relaxed text-ink-2">{product.description[lang] || tx("აღწერა მალე დაემატება.", "Description coming soon.")}</p>
        </section>
        {specs.length > 0 && (
          <section aria-labelledby="specs-title">
            <h2 id="specs-title" className="font-display text-[22px] font-bold">{t.specifications}</h2>
            <dl className="mt-3 divide-y divide-line rounded-[20px] border border-line bg-card px-4">
              {specs.map((s) => (
                <div key={s.label.en} className="grid grid-cols-[minmax(0,40%)_1fr] gap-4 py-3 text-sm">
                  <dt className="text-ink-3">{s.label[lang]}</dt>
                  <dd className="text-ink">{s.value[lang]}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>

      <section id="reviews" aria-labelledby="reviews-title" className="mx-auto mt-12 max-w-7xl scroll-mt-40 px-4 sm:px-6">
        <h2 id="reviews-title" className="font-display text-[22px] font-bold">{tx("შეფასებები", "Reviews")}</h2>
        {reviews.length === 0 ? (
          <div className="mt-3 rounded-[20px] border border-dashed border-line bg-card p-6 text-center">
            <p className="font-semibold text-ink">{tx("ჯერ შეფასება არ არის", "No reviews yet")}</p>
            <p className="mt-1 text-sm text-ink-3">{tx("შეფასებები გამოჩნდება მას შემდეგ, რაც მყიდველები პროდუქტს მიიღებენ.", "Reviews appear once customers have received this product.")}</p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
            <div className="rounded-[20px] bg-paper-2 p-5">
              <p className="font-display text-5xl font-bold text-ink">{product.rating!.toFixed(1)}</p>
              <div className="mt-1"><Rating rating={product.rating!} count={product.reviewCount ?? 0} /></div>
              <p className="mt-3 text-xs text-ink-3">{tx("სადემონსტრაციო შეფასებები — რეალური მიმოხილვები არ არის.", "Demo reviews — not real customer reviews.")}</p>
            </div>
            <ul className="divide-y divide-line">
              {reviews.map((r) => (
                <li key={r.id} className="py-4 first:pt-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="flex text-star" aria-label={`${r.rating} / 5`}>
                      {[1, 2, 3, 4, 5].map((i) => <StarIcon key={i} size={14} filled={r.rating >= i} className={r.rating >= i ? "" : "text-line"} />)}
                    </span>
                    <span className="text-sm font-semibold text-ink">{r.author}</span>
                    <time className="text-xs text-ink-3" dateTime={r.date}>{new Date(r.date).toLocaleDateString(lang === "ka" ? "ka-GE" : "en-GB", { day: "numeric", month: "long", year: "numeric" })}</time>
                    <span className="rounded-full bg-paper-2 px-2 py-0.5 text-[11px] text-ink-3">{tx("სადემო", "Demo")}</span>
                  </div>
                  <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-ink-2">{r.text[lang]}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {related.length > 0 && (
        <Section id="related" title={tx("მსგავსი პროდუქტები", "Related products")}>
          <ProductRail label={tx("მსგავსი პროდუქტები", "Related products")} products={related} />
        </Section>
      )}
    </div>
  );
}
