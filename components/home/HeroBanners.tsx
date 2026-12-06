"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ProductImage } from "@/components/product/ProductImage";
import { useStore } from "@/components/providers/StoreProvider";
import { ArrowRight, ChevronLeft, ChevronRight, PauseIcon, PlayIcon, TruckIcon } from "@/components/ui/icons";
import { unsplash } from "@/lib/categories";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";

/**
 * Alfama pastel hero: each slide is a painted façade (a solid pastel wall)
 * with the photo set into an arched window. Text always sits on the solid wall in ink.
 */
const SLIDES = [
  {
    key: 1,
    href: "/category/phones-gadgets",
    image: unsplash("1505740420928-5e560c06d30e", 1000),
    wall: "bg-sky",
    sill: "bg-sky-50",
    tag: "bg-white text-azul",
  },
  {
    key: 2,
    href: "/georgian",
    image: unsplash("1578500494198-246f612d3b3d", 1000),
    wall: "bg-ochre",
    sill: "bg-ochre-50",
    tag: "bg-white text-ochre-700",
  },
  {
    key: 3,
    href: "/category/home-interior",
    image: unsplash("1522771739844-6a9f6d5f14af", 1000),
    wall: "bg-rose",
    sill: "bg-rose-50",
    tag: "bg-white text-rose-700",
  },
] as const;

const INTERVAL = 6500;

export function HeroBanners() {
  const { t, lang } = useStore();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);

  const go = useCallback((i: number) => setIndex((i + SLIDES.length) % SLIDES.length), []);

  useEffect(() => {
    if (!playing || hovered) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), INTERVAL);
    return () => window.clearInterval(id);
  }, [playing, hovered]);

  const copy = [
    { eyebrow: t.heroEyebrow1, title: t.heroTitle1, text: t.heroText1, cta: t.heroCta1 },
    { eyebrow: t.heroEyebrow2, title: t.heroTitle2, text: t.heroText2, cta: t.heroCta2 },
    { eyebrow: t.heroEyebrow3, title: t.heroTitle3, text: t.heroText3, cta: t.heroCta3 },
  ];

  return (
    <div className="mx-auto mt-4 grid max-w-7xl gap-4 px-4 sm:mt-6 sm:px-6 lg:grid-cols-3">
      <section
        aria-roledescription="carousel"
        aria-label={lang === "ka" ? "სარეკლამო ბანერები" : "Promotions"}
        className="relative overflow-hidden rounded-[28px] lg:col-span-2"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
      >
        <div className="relative h-[476px] min-[380px]:h-[436px] sm:h-[440px] lg:h-full lg:min-h-[440px]">
          {SLIDES.map((s, i) => {
            const c = copy[i];
            const active = i === index;
            return (
              <div
                key={s.key}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} / ${SLIDES.length}`}
                aria-hidden={!active}
                inert={!active}
                className={`absolute inset-0 ${s.wall} transition-opacity duration-700 ${active ? "opacity-100" : "pointer-events-none opacity-0"}`}
              >
                <div className="grid h-full grid-rows-[168px_1fr] sm:grid-cols-[1.05fr_1fr] sm:grid-rows-1">
                  {/* Arched window */}
                  <div className="relative order-1 px-6 pt-5 sm:order-2 sm:py-8 sm:pl-2 sm:pr-8">
                    <div className={`relative mx-auto h-full w-[min(200px,60%)] sm:w-full sm:max-w-[340px] ${s.sill} rounded-t-full rounded-b-[20px] p-2.5`}>
                      <ProductImage
                        src={s.image}
                        alt=""
                        fallbackLabel=" "
                        priority={i === 0}
                        sizes="(min-width: 1024px) 340px, (min-width: 640px) 40vw, 260px"
                        className="h-full w-full rounded-t-full rounded-b-[14px]"
                      />
                    </div>
                  </div>
                  {/* Copy on the solid wall */}
                  <div className="order-2 flex flex-col justify-start px-6 pb-16 pt-4 text-ink sm:order-1 sm:justify-center sm:pb-20 sm:pl-10 sm:pr-4 sm:pt-8">
                    <p className={`mb-2 inline-flex w-fit sm:mb-3 items-center rounded-full px-3 py-1 text-xs font-semibold ${s.tag}`}>{c.eyebrow}</p>
                    <h2 className="font-display text-[24px] font-bold leading-[1.18] tracking-tight min-[380px]:text-[26px] sm:text-[30px] xl:text-[38px]">{c.title}</h2>
                    <p className="mt-3 hidden max-w-md text-[15px] leading-relaxed text-ink-2 sm:block">{c.text}</p>
                    <Link
                      href={s.href}
                      tabIndex={active ? 0 : -1}
                      className="mt-4 inline-flex h-12 w-fit shrink-0 sm:mt-6 items-center gap-2 rounded-full bg-plum px-6 font-semibold text-white transition hover:bg-plum-700"
                    >
                      {c.cta} <ArrowRight size={18} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="absolute bottom-3 left-4 right-4 z-20 flex items-center justify-between sm:bottom-4 sm:left-8 sm:right-6">
          <div className="flex items-center">
            {SLIDES.map((s, i) => (
              <button
                key={s.key}
                type="button"
                onClick={() => go(i)}
                aria-label={`${t.heroGoTo} ${i + 1}`}
                aria-current={i === index}
                className="group grid h-11 w-11 place-items-center"
              >
                <span className={`block h-2.5 rounded-full transition-all ${i === index ? "w-8 bg-plum" : "w-2.5 bg-plum/30 group-hover:bg-plum/60"}`} />
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? t.heroPause : t.heroPlay}
              className="grid h-11 w-11 place-items-center rounded-full text-ink hover:bg-white/60"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white/70">{playing ? <PauseIcon size={14} /> : <PlayIcon size={14} />}</span>
            </button>
          </div>
          <div className="hidden gap-2 sm:flex">
            <button type="button" onClick={() => go(index - 1)} aria-label={t.heroPrev} className="grid h-11 w-11 place-items-center rounded-full bg-white text-ink hover:bg-paper">
              <ChevronLeft size={18} />
            </button>
            <button type="button" onClick={() => go(index + 1)} aria-label={t.heroNext} className="grid h-11 w-11 place-items-center rounded-full bg-white text-ink hover:bg-paper">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </section>

      <SidePromos className="hidden lg:grid lg:grid-cols-1 lg:grid-rows-2" />
    </div>
  );
}

/** Delivery and hiking promos. Beside the hero on desktop; below the deals on phones and tablets. */
export function SidePromos({ className = "" }: { className?: string }) {
  const { lang } = useStore();
  return (
      <div className={`gap-4 ${className}`}>
        <Link href="/help/delivery" className="group relative overflow-hidden rounded-[28px] bg-mint p-6 text-ink">
          <span className="relative z-10 grid h-11 w-11 place-items-center rounded-full bg-white text-leaf">
            <TruckIcon size={22} />
          </span>
          <p className="relative z-10 mt-4 max-w-[15rem] font-display text-[22px] font-bold leading-tight">
            {lang === "ka" ? "შეუკვეთე 14:00‑მდე — მიიღე დღესვე" : "Order by 14:00, get it today"}
          </p>
          <p className="relative z-10 mt-2 text-sm text-ink-2">
            {lang === "ka"
              ? "მიტანის ფასი შეკვეთისას"
              : "Delivery price at checkout"}
          </p>
          <span className="relative z-10 mt-3 inline-flex items-center gap-1 text-sm font-semibold group-hover:underline">
            {lang === "ka" ? "მიტანის პირობები" : "Delivery details"} <ArrowRight size={16} />
          </span>
          {/* Façade arches */}
          <div className="pointer-events-none absolute -bottom-2 right-4 hidden items-end gap-2 min-[420px]:flex sm:hidden xl:flex" aria-hidden="true">
            <span className="h-20 w-10 rounded-t-full bg-white/50" />
            <span className="h-28 w-10 rounded-t-full bg-white/70" />
            <span className="h-16 w-10 rounded-t-full bg-white/40" />
          </div>
        </Link>
        <Link href="/category/sports-leisure" className="group relative min-h-[200px] overflow-hidden rounded-[28px] bg-sky-50 p-6 text-ink">
          <div className="relative z-10 max-w-[58%] min-w-0">
            <p className="text-sm font-semibold text-azul">{lang === "ka" ? "ლაშქრობის სეზონი" : "Hiking season"}</p>
            <p className="mt-1 font-display text-lg font-bold leading-tight [overflow-wrap:anywhere] sm:text-xl">
              {lang === "ka" ? "აღჭურვილობა ყაზბეგისა და თუშეთისთვის" : "Gear for Kazbegi and Tusheti"}
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold group-hover:underline">
              {lang === "ka" ? "ნახვა" : "Shop now"} <ArrowRight size={16} />
            </span>
          </div>
          <div className="absolute bottom-0 right-5 top-5 w-[38%] rounded-t-full bg-sky p-2">
            <ProductImage
              src={unsplash("1504280390367-361c6d9f38f4", 600)}
              alt=""
              fallbackLabel=" "
              sizes="(min-width: 1024px) 150px, 30vw"
              className="h-full w-full rounded-t-full"
              imgClassName="duration-700 group-hover:scale-105"
            />
          </div>
        </Link>
      </div>
  );
}
