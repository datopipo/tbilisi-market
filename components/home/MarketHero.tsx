"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ProductImage } from "@/components/product/ProductImage";
import { useStore } from "@/components/providers/StoreProvider";
import { ChevronLeft, ChevronRight } from "@/components/ui/icons";
import { CATEGORIES, unsplash } from "@/lib/categories";
import { PRODUCTS } from "@/lib/products";
import { childrenOf, isUnder } from "@/lib/taxonomy";

/**
 * Marketplace-style home top: a full-width promotional banner that fades into the grey
 * page, followed by the category cards.
 */
const SLIDES = [
  { key: 1, href: "/category/phones-gadgets", image: unsplash("1505740420928-5e560c06d30e", 1600), wall: "bg-paper-2" },
  { key: 2, href: "/georgian", image: unsplash("1578500494198-246f612d3b3d", 1600), wall: "bg-ochre-50" },
  { key: 3, href: "/category/home-interior", image: unsplash("1522771739844-6a9f6d5f14af", 1600), wall: "bg-rose-50" },
] as const;
const INTERVAL = 7000;

export function MarketHero() {
  const { t, lang } = useStore();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const go = useCallback((i: number) => setIndex((i + SLIDES.length) % SLIDES.length), []);
  const copy = [
    { eyebrow: t.heroEyebrow1, title: t.heroTitle1, cta: t.heroCta1 },
    { eyebrow: t.heroEyebrow2, title: t.heroTitle2, cta: t.heroCta2 },
    { eyebrow: t.heroEyebrow3, title: t.heroTitle3, cta: t.heroCta3 },
  ];

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), INTERVAL);
    return () => window.clearInterval(id);
  }, [paused]);

  return (
    <div className="bg-paper pt-3 sm:pt-5">
      <section
        aria-roledescription="carousel"
        aria-label={lang === "ka" ? "სარეკლამო ბანერები" : "Promotions"}
        className="relative mx-auto w-[calc(100%-2rem)] max-w-shop overflow-hidden rounded-2xl border border-plum/15 sm:w-[calc(100%-3rem)]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <div className="relative grid min-h-[150px] overflow-hidden sm:min-h-[250px] lg:min-h-[320px]">
          {SLIDES.map((s, i) => {
            const active = i === index;
            return (
              <div
                key={s.key}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} / ${SLIDES.length}`}
                aria-hidden={!active}
                inert={!active}
                className={`col-start-1 row-start-1 grid grid-cols-1 sm:grid-cols-[1.1fr_1fr] ${s.wall} transition-opacity duration-700 ${active ? "opacity-100" : "pointer-events-none opacity-0"}`}
              >
                <div className="flex min-w-0 flex-col justify-center px-5 py-5 sm:pl-16 sm:pr-8 lg:pl-20 lg:py-10">
                  <p className="hidden text-sm font-semibold text-rose-700 sm:block">{copy[i].eyebrow}</p>
                  <h2 className="max-w-xl font-[family-name:var(--font-serif-ge)] max-w-[22ch] text-balance text-[21px] font-bold leading-snug text-plum sm:mt-2 sm:text-3xl lg:text-[44px]">{copy[i].title}</h2>
                  <Link href={s.href} tabIndex={active ? 0 : -1} className="mt-3 inline-flex h-11 w-fit items-center whitespace-nowrap rounded-full bg-plum px-5 text-sm font-semibold text-paper hover:bg-plum-700 sm:mt-5 sm:px-6">
                    {copy[i].cta}
                  </Link>
                </div>
                <div className="relative hidden min-w-0 sm:block">
                  <ProductImage src={s.image} alt="" fallbackLabel=" " priority={i === 0} sizes="(min-width: 1500px) 700px, 48vw" className="absolute inset-0 h-full w-full" />
                </div>
              </div>
            );
          })}
          <button type="button" onClick={() => go(index - 1)} aria-label={lang === "ka" ? "წინა ბანერი" : "Previous banner"} className="absolute left-0 top-1/2 z-10 hidden h-20 w-14 -translate-y-1/2 place-items-center text-ink/70 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:grid">
            <ChevronLeft size={40} />
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label={lang === "ka" ? "შემდეგი ბანერი" : "Next banner"} className="absolute right-0 top-1/2 z-10 hidden h-20 w-14 -translate-y-1/2 place-items-center text-ink/70 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:grid">
            <ChevronRight size={40} />
          </button>
        </div>
      </section>
      <CategoryCards />
    </div>
  );
}

/** Phones and tablets: a swipeable strip of category shortcuts. Desktop: four cards, each with four different subcategories. */
function CategoryCards() {
  const { lang } = useStore();
  const cards = CATEGORIES.slice(0, 4).map((c) => {
    const tiles = childrenOf(c.id)
      .slice(0, 4)
      .map((sub) => {
        const product = PRODUCTS.find((p) => p.category === sub.id || isUnder(p.category, sub.id));
        return { key: sub.id, href: `/category/${sub.id}`, image: product?.image ?? c.image, label: sub.name[lang] };
      });
    return { c, tiles };
  });

  return (
    <>
      <nav aria-label={lang === "ka" ? "კატეგორიები" : "Categories"} className="lg:hidden">
        <ul className="no-scrollbar flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 pt-3 sm:scroll-px-6 sm:px-6">
          {CATEGORIES.map((c) => (
            <li key={c.id} className="shrink-0 snap-start">
              <Link href={`/category/${c.id}`} className="flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full border border-plum/15 bg-card py-1 pl-1 pr-4 text-sm font-semibold text-plum hover:border-plum/40">
                <ProductImage src={c.image} alt="" fallbackLabel=" " sizes="40px" className={`h-10 w-10 shrink-0 rounded-full ${c.tint}`} />
                {c.name[lang]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <ul className="mx-auto mt-4 hidden w-[calc(100%-3rem)] max-w-shop grid-cols-4 gap-5 lg:grid">
        {cards.map(({ c, tiles }) => (
          <li key={c.id} className="flex flex-col rounded-2xl border border-line border-b-2 border-b-butter bg-card p-5">
            <h2 className="font-display text-lg font-bold leading-snug text-plum xl:text-xl">{c.name[lang]}</h2>
            <ul className="mt-3 grid flex-1 grid-cols-2 gap-x-4 gap-y-3">
              {tiles.map((tile) => (
                <li key={tile.key}>
                  <Link href={tile.href} className="group block">
                    <ProductImage src={tile.image} alt="" fallbackLabel=" " sizes="(min-width: 1024px) 160px, 22vw" className="aspect-square w-full rounded-xl bg-paper-2" imgClassName="duration-500 group-hover:scale-105" />
                    <span className="mt-1.5 line-clamp-2 min-h-[2.5em] text-[13px] leading-tight text-ink-2 group-hover:text-plum group-hover:underline">{tile.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={`/category/${c.id}`} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-plum underline-offset-4 hover:underline">
              {lang === "ka" ? "ყველას ნახვა" : "See more"}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
