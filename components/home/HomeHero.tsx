"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Price } from "@/components/product/Price";
import { ProductImage } from "@/components/product/ProductImage";
import { useStore } from "@/components/providers/StoreProvider";
import { CartIcon, ChevronDown } from "@/components/ui/icons";
import { CATEGORIES } from "@/lib/categories";
import { DISTRICTS, FREE_DELIVERY_THRESHOLD, SAME_DAY_CUTOFF_HOUR } from "@/lib/delivery";
import { PRODUCTS } from "@/lib/products";
import type { Product } from "@/lib/types";

/** "In <district>" in Georgian. Adjectives and nouns ending in ი decline, so each name is written out. */
const IN_DISTRICT: Record<string, string> = {
  vake: "ვაკეში",
  saburtalo: "საბურთალოზე",
  vera: "ვერაზე",
  mtatsminda: "მთაწმინდაზე",
  "didi-dighomi": "დიდ დიღომში",
  didube: "დიდუბეში",
  nadzaladevi: "ნაძალადევში",
  gldani: "გლდანში",
  isani: "ისანში",
  samgori: "სამგორში",
  chughureti: "ჩუღურეთში",
  krtsanisi: "კრწანისში",
};

/** Minutes left until today's same-day cutoff, read on the client only so the server and browser agree. */
function useMinutesToCutoff() {
  const [minutes, setMinutes] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const cutoff = new Date(now);
      cutoff.setHours(SAME_DAY_CUTOFF_HOUR, 0, 0, 0);
      setMinutes(Math.floor((cutoff.getTime() - now.getTime()) / 60000));
    };
    tick();
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, []);
  return minutes;
}

function formatLeft(min: number, ka: boolean) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (ka) return h > 0 ? `${h} სთ ${m} წთ` : `${m} წთ`;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

/** The deal with the biggest discount that can still be bought. */
function dealOfTheDay() {
  return PRODUCTS.filter((p) => p.stock > 0 && p.oldPrice && p.oldPrice > p.price).sort(
    (a, b) => (b.oldPrice! - b.price) / b.oldPrice! - (a.oldPrice! - a.price) / a.oldPrice!,
  )[0];
}

/**
 * The landing opens with the promise that matters most in this market: when it arrives.
 * The district in the headline is the picker itself, so changing it rewrites the promise.
 */
export function HomeHero() {
  const { lang, district, setDistrictId } = useStore();
  const ka = lang === "ka";
  const minutes = useMinutesToCutoff();
  const beforeCutoff = minutes !== null && minutes > 0;
  const today = district.sameDay && (minutes === null || beforeCutoff);
  const deal = dealOfTheDay();

  const place = ka ? IN_DISTRICT[district.id] ?? district.name.ka : district.name.en;
  const fee = `${district.fee} ₾`;

  return (
    <div className="bg-paper">
      <section aria-labelledby="hero-title" className="mx-auto grid w-[calc(100%-2rem)] max-w-shop gap-6 pt-6 sm:w-[calc(100%-3rem)] sm:pt-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10 lg:pt-12">
        <div className="min-w-0 self-center">
          <h2 id="hero-title" aria-label={ka ? `${place} ${today ? "დღესვე" : "ხვალ"} მოგიტანთ` : `${today ? "Today" : "Tomorrow"} we deliver to ${place}`} className="font-[family-name:var(--font-serif-ge)] text-[34px] font-bold leading-[1.15] text-plum sm:text-[52px] lg:text-[72px]">
            {ka ? null : <>{today ? "Today " : "Tomorrow "}we deliver to </>}
            <span className="relative inline-flex items-baseline gap-1 rounded-lg bg-[linear-gradient(transparent_58%,var(--color-butter)_58%,var(--color-butter)_92%,transparent_92%)] px-1 -mx-1 hover:bg-[linear-gradient(transparent_58%,var(--color-butter-600)_58%,var(--color-butter-600)_92%,transparent_92%)] focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-plum">
              {place}
              <ChevronDown size={28} className="self-center text-plum/60 sm:h-9 sm:w-9" aria-hidden="true" />
              <select
                aria-label={ka ? "მიტანის უბანი" : "Delivery district"}
                value={district.id}
                onChange={(e) => setDistrictId(e.target.value)}
                className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
              >
                {DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>{d.name[lang]}</option>
                ))}
              </select>
            </span>
            {ka ? <> <span className="lg:block">{today ? "დღესვე" : "ხვალ"} მოგიტანთ</span></> : null}
          </h2>

          <p className="mt-4 max-w-[52ch] text-base leading-relaxed text-ink-2 sm:mt-5 sm:text-lg">
            {today && beforeCutoff
              ? ka
                ? `შეუკვეთე ${SAME_DAY_CUTOFF_HOUR}:00-მდე, დარჩა ${formatLeft(minutes!, true)}. მიტანა ${district.window.ka.replace("დღეს, ", "")}, ${fee}.`
                : `Order by ${SAME_DAY_CUTOFF_HOUR}:00, ${formatLeft(minutes!, false)} left. Delivery ${district.window.en.replace("Today, ", "")}, ${fee}.`
              : district.sameDay
                ? ka
                  ? `დღევანდელი შეკვეთების მიღება ${SAME_DAY_CUTOFF_HOUR}:00-ზე დასრულდა. ახლა შეკვეთილს ხვალ მოგიტანთ, ${fee}.`
                  : `Today's orders closed at ${SAME_DAY_CUTOFF_HOUR}:00. Order now for tomorrow, ${fee}.`
                : ka
                  ? `მიტანა ${district.window.ka.toLowerCase()}, ${fee}.`
                  : `Delivery ${district.window.en.toLowerCase()}, ${fee}.`}{" "}
            {ka ? `${FREE_DELIVERY_THRESHOLD} ₾-დან მიტანა უფასოა.` : `Free over ${FREE_DELIVERY_THRESHOLD} ₾.`}
          </p>

          <div className="mt-6 flex flex-wrap gap-2.5 sm:mt-8 sm:gap-3">
            <Link href="/deals" className="inline-flex h-12 items-center rounded-full bg-plum px-5 font-semibold sm:px-6 text-paper hover:bg-plum-700">
              {ka ? "დღის შეთავაზებები" : "Today's deals"}
            </Link>
            <Link href="#categories" className="inline-flex h-12 items-center rounded-full border border-plum/25 px-5 font-semibold sm:px-6 text-plum hover:border-plum hover:bg-blush-3">
              {ka ? "ყველა კატეგორია" : "All categories"}
            </Link>
          </div>
        </div>

        {deal && (
          <aside aria-labelledby="deal-title" className="rounded-[22px] bg-blush p-3 pt-4 sm:p-4 lg:self-start">
            <h2 id="deal-title" className="px-1 pb-3 font-[family-name:var(--font-serif-ge)] text-xl font-bold text-plum">
              {ka ? "დღის შეთავაზება" : "Deal of the day"}
            </h2>
            <DealCard product={deal} />
          </aside>
        )}
      </section>

      <CategoryIndex />
    </div>
  );
}

/** The day's deal: a row on phones and tablets, a tall card beside the headline on desktop. */
function DealCard({ product }: { product: Product }) {
  const { lang, t, addToCart, showToast, openQuickView } = useStore();
  const ka = lang === "ka";
  const off = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  return (
    <div className="grid grid-cols-[112px_minmax(0,1fr)] gap-4 rounded-2xl bg-card p-3 sm:grid-cols-[150px_minmax(0,1fr)] lg:grid-cols-1 lg:p-4">
      <Link href={`/product/${product.slug}`} className="relative block overflow-hidden rounded-xl bg-paper-2" tabIndex={-1} aria-hidden="true">
        <ProductImage src={product.image} alt="" fallbackLabel={product.brand} sizes="(min-width: 1024px) 300px, 150px" className="aspect-square w-full" />
        {off > 0 && <span className="absolute left-2 top-2 rounded-full bg-carmine px-2 py-0.5 text-xs font-bold text-white">−{off}%</span>}
      </Link>
      <div className="flex min-w-0 flex-col">
        <p className="text-xs text-ink-3">{product.brand}</p>
        <Link href={`/product/${product.slug}`} className="mt-0.5 line-clamp-2 font-semibold leading-snug text-ink hover:text-plum hover:underline">
          {product.name[lang]}
        </Link>
        <div className="mt-2"><Price price={product.price} oldPrice={product.oldPrice} /></div>
        <button
          type="button"
          onClick={() => {
            if (product.variants?.length) return openQuickView(product.id);
            showToast({
              message: addToCart(product.id)
                ? `${t.addedToCart}: ${product.name[lang]}`
                : ka ? "კალათაში უკვე არის ხელმისაწვდომი მთელი მარაგი." : "Your cart already holds all available stock.",
            });
          }}
          className="mt-3 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-buy px-4 text-sm font-semibold text-night hover:bg-buy-600 lg:mt-4"
        >
          <CartIcon size={18} /> {ka ? "კალათაში" : "Add to cart"}
        </button>
      </div>
    </div>
  );
}

/** Every top-level category in one row: round photo, name underneath. Swipes sideways on small screens. */
function CategoryIndex() {
  const { lang } = useStore();
  return (
    <nav id="categories" aria-label={lang === "ka" ? "კატეგორიები" : "Categories"} className="mx-auto mt-10 max-w-shop scroll-mt-24 sm:mt-14">
      <ul className="no-scrollbar flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:scroll-px-6 sm:px-6 xl:grid xl:grid-cols-12 xl:gap-5 xl:overflow-visible">
        {CATEGORIES.map((c) => (
          <li key={c.id} className="w-[92px] shrink-0 snap-start sm:w-[108px] xl:w-auto">
            <Link href={`/category/${c.id}`} className="group flex flex-col items-center gap-2 rounded-2xl p-1 text-center">
              <ProductImage
                src={c.image}
                alt=""
                fallbackLabel=" "
                sizes="108px"
                className={`aspect-square w-full rounded-full ring-1 ring-plum/10 transition group-hover:ring-2 group-hover:ring-plum/40 ${c.tint}`}
                imgClassName="duration-500 group-hover:scale-105"
              />
              <span className="line-clamp-2 min-h-[2.6em] text-[13px] font-semibold leading-tight text-plum">{c.name[lang]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
