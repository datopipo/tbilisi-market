"use client";

import { ProductImage } from "@/components/product/ProductImage";
import Link from "next/link";
import { useStore } from "@/components/providers/StoreProvider";
import { CATEGORIES } from "@/lib/categories";
import { PRODUCTS } from "@/lib/products";
import { isUnder } from "@/lib/taxonomy";
import { Section } from "./Section";

export function CategoryGrid() {
  const { t, lang } = useStore();
  return (
    <Section id="categories" title={t.shopByCategory} subtitle={t.shopByCategorySub}>
      <ul
        aria-label={t.shopByCategory}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-4 lg:overflow-visible lg:px-0"
      >
        {CATEGORIES.map((c) => {
          const count = PRODUCTS.filter((p) => isUnder(p.category, c.id)).length;
          return (
            <li key={c.id} className="w-[148px] shrink-0 snap-start sm:w-[160px] lg:w-auto">
              <Link
                href={`/category/${c.id}`}
                className={`group flex h-full flex-col overflow-hidden rounded-[20px] ${c.tint} p-2 transition hover:-translate-y-0.5 hover:shadow-card`}
              >
                <ProductImage
                  src={c.image}
                  alt=""
                  fallbackLabel={c.name[lang]}
                  sizes="(min-width: 1024px) 16vw, 150px"
                  className="aspect-square rounded-t-full rounded-b-[14px]"
                  imgClassName="duration-700 group-hover:scale-105"
                />
                <div className="px-2 pb-2 pt-3">
                  <p className="text-sm font-semibold leading-tight text-ink">{c.name[lang]}</p>
                  <p className="mt-0.5 text-xs text-ink-3">
                    {count > 0 ? `${count} ${lang === "ka" ? "პროდუქტი" : "products"}` : lang === "ka" ? "მალე დაემატება" : "Coming soon"}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
