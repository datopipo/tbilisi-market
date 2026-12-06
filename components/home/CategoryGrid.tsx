"use client";

import { ProductImage } from "@/components/product/ProductImage";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { CATEGORIES } from "@/lib/categories";
import { PRODUCTS } from "@/lib/products";
import { isUnder } from "@/lib/taxonomy";
import { Section } from "./Section";

export function CategoryGrid() {
  const [expanded, setExpanded] = useState(false);
  const { t, lang } = useStore();
  return (
    <Section id="categories" title={t.shopByCategory}>
      <ul
        id="category-directory"
        aria-label={t.shopByCategory}
        className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6 lg:gap-4"
      >
        {CATEGORIES.map((c, i) => {
          const count = PRODUCTS.filter((p) => isUnder(p.category, c.id)).length;
          return (
            <li key={c.id} className={i >= 4 && !expanded ? "hidden lg:block" : ""}>
              <Link
                href={`/category/${c.id}`}
                className={`group flex h-full flex-col overflow-hidden rounded-[20px] ${c.tint} p-2 transition hover:-translate-y-0.5 hover:shadow-card`}
              >
                <ProductImage
                  src={c.image}
                  alt=""
                  fallbackLabel={c.name[lang]}
                  sizes="(min-width: 1280px) 190px, (min-width: 1024px) 16vw, (min-width: 640px) 25vw, 46vw"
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
      {CATEGORIES.length > 4 && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="category-directory"
          onClick={() => setExpanded(!expanded)}
          className="mt-4 min-h-11 w-full rounded-full border border-ink/20 text-sm font-semibold text-ink hover:bg-paper-2 lg:hidden"
        >
          {expanded
            ? (lang === "ka" ? "ნაკლების ჩვენება" : "Show fewer categories")
            : (lang === "ka" ? `ყველა კატეგორია (${CATEGORIES.length})` : `Show all ${CATEGORIES.length} categories`)}
        </button>
      )}
    </Section>
  );
}
