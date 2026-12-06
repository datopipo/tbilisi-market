"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Breadcrumbs, type Crumb } from "@/components/layout/Breadcrumbs";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard } from "@/components/product/ProductCard";
import { Overlay } from "@/components/ui/Overlay";
import { CloseIcon, SearchIcon } from "@/components/ui/icons";
import { activeFilterCount, applyFilters, baseProducts, filtersToQuery, parseFilters, SORTS, type Collection, type Filters, type SortKey } from "@/lib/listing";
import { childrenOf, getNode, topOf } from "@/lib/taxonomy";
import { POPULAR_SEARCHES } from "@/lib/i18n";
import { FiltersPanel } from "./Filters";

const PAGE = 24;

type Props = {
  title: string;
  subtitle?: string;
  crumbs: Crumb[];
  category?: string;
  collection?: Collection;
  /** Search page: the query comes from ?q= */
  search?: boolean;
};

export function ListingPage({ title, subtitle, crumbs, category, collection, search }: Props) {
  const { lang, tx, catalogVersion } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const q = search ? (sp.get("q") ?? "") : undefined;
  const filters = useMemo(() => parseFilters(new URLSearchParams(sp.toString())), [sp]);
  const [shown, setShown] = useState(PAGE);
  const [drawer, setDrawer] = useState(false);

  // catalogVersion: live prices and stock change the products in place, so re-filter and re-sort.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const base = useMemo(() => baseProducts({ category, collection, query: q }), [category, collection, q, catalogVersion]);
  const results = useMemo(() => applyFilters(base, filters), [base, filters]);
  const active = activeFilterCount(filters);

  // Narrower categories: children of this category, or the top-level ones present in the results.
  const subOptions = useMemo(() => {
    if (category) return childrenOf(category).map((n) => n.id).filter((id) => base.some((p) => p.category === id || topOf(p.category) === id || getNode(p.category)?.parent === id));
    return [...new Set(base.map((p) => topOf(p.category)))];
  }, [category, base]);

  const update = (f: Filters) => {
    setShown(PAGE);
    router.replace(`${pathname}${filtersToQuery(f, { q })}`, { scroll: false });
  };
  const clearAll = () => update({ brands: [], inStock: false, georgian: false, sale: false, sort: filters.sort });

  const sortLabels: Record<SortKey, string> = {
    popular: tx("პოპულარული", "Most popular"),
    "price-asc": tx("ფასი: იაფიდან", "Price: low to high"),
    "price-desc": tx("ფასი: ძვირიდან", "Price: high to low"),
    discount: tx("ყველაზე დიდი ფასდაკლება", "Biggest discount"),
    rating: tx("საუკეთესო შეფასება", "Top rated"),
    new: tx("ახალი", "Newest"),
  };

  const chips: { label: string; clear: () => void }[] = [];
  if (filters.sub) chips.push({ label: getNode(filters.sub)?.name[lang] ?? filters.sub, clear: () => update({ ...filters, sub: undefined }) });
  filters.brands.forEach((b) => chips.push({ label: b, clear: () => update({ ...filters, brands: filters.brands.filter((x) => x !== b) }) }));
  if (filters.min !== undefined || filters.max !== undefined)
    chips.push({ label: `${filters.min ?? 0}–${filters.max ?? "∞"} ₾`, clear: () => update({ ...filters, min: undefined, max: undefined }) });
  if (filters.inStock) chips.push({ label: tx("მარაგში", "In stock"), clear: () => update({ ...filters, inStock: false }) });
  if (filters.sale) chips.push({ label: tx("ფასდაკლებით", "On sale"), clear: () => update({ ...filters, sale: false }) });
  if (filters.georgian) chips.push({ label: tx("ქართული ნაწარმი", "Made in Georgia"), clear: () => update({ ...filters, georgian: false }) });
  if (filters.rating) chips.push({ label: `${filters.rating}+ ★`, clear: () => update({ ...filters, rating: undefined }) });

  const panel = <FiltersPanel filters={filters} onChange={update} base={base} subOptions={subOptions} />;
  const countText = `${results.length} ${tx("პროდუქტი", results.length === 1 ? "product" : "products")}`;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-6 pt-5 sm:px-6 sm:pt-8">
      <Breadcrumbs items={crumbs} />
      <header className="mt-3">
        <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-4xl">
          {search ? (q ? <>{tx("ძიება", "Search")}: „{q}“</> : tx("ძიება", "Search")) : title}
        </h1>
        {subtitle && <p className="mt-1 text-ink-3">{subtitle}</p>}
      </header>

      {base.length === 0 ? (
        <EmptyScope search={search} q={q} />
      ) : (
        <div className="mt-6 lg:grid lg:grid-cols-[264px_1fr] lg:gap-8">
          <aside className="hidden lg:block" aria-label={tx("ფილტრები", "Filters")}>
            <div className="sticky top-44 max-h-[calc(100vh-12rem)] overflow-y-auto rounded-[20px] border border-line bg-card p-4">{panel}</div>
          </aside>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-3" aria-live="polite">{countText}</p>
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDrawer(true)}
                  className="relative inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/20 bg-card px-4 text-sm font-semibold text-ink hover:border-ink lg:hidden"
                >
                  {tx("ფილტრები", "Filters")}
                  {active > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] text-white">{active}</span>}
                </button>
                <label className="flex min-w-0 items-center gap-2 text-sm text-ink-3">
                  <span className="hidden sm:inline">{tx("დალაგება", "Sort")}</span>
                  <select
                    value={filters.sort}
                    onChange={(e) => update({ ...filters, sort: e.target.value as SortKey })}
                    aria-label={tx("დალაგება", "Sort by")}
                    className="min-h-11 min-w-0 max-w-[11.5rem] rounded-full border border-ink/20 bg-card pl-4 pr-8 text-sm font-semibold text-ink focus:border-azul focus:outline-none"
                  >
                    {SORTS.map((s) => (
                      <option key={s} value={s}>{sortLabels[s]}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {chips.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {chips.map((c) => (
                  <button key={c.label} type="button" onClick={c.clear} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-paper-2 px-3 text-sm text-ink hover:bg-rose-50" aria-label={`${tx("მოხსნა", "Remove")}: ${c.label}`}>
                    {c.label} <CloseIcon size={14} />
                  </button>
                ))}
                <button type="button" onClick={clearAll} className="min-h-9 px-2 text-sm font-semibold text-azul hover:underline">
                  {tx("ყველას გასუფთავება", "Clear all")}
                </button>
              </div>
            )}

            {results.length === 0 ? (
              <div className="mt-6 flex flex-col items-center gap-3 rounded-[28px] border border-dashed border-line bg-card px-6 py-14 text-center">
                <p className="font-display text-xl font-bold">{tx("ამ ფილტრებით ვერაფერი მოიძებნა", "Nothing matches these filters")}</p>
                <p className="text-sm text-ink-3">{tx("მოხსენი ერთ-ერთი ფილტრი ან გაასუფთავე ყველა.", "Remove a filter or clear them all.")}</p>
                <button type="button" onClick={clearAll} className="mt-1 rounded-full bg-buy px-5 py-3 text-sm font-semibold text-night hover:bg-buy-600">
                  {tx("ფილტრების გასუფთავება", "Clear filters")}
                </button>
              </div>
            ) : (
              <>
                <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                  {results.slice(0, shown).map((p, i) => (
                    <li key={p.id}><ProductCard product={p} priority={i < 4} /></li>
                  ))}
                </ul>
                {shown < results.length && (
                  <div className="mt-8 flex flex-col items-center gap-2">
                    <p className="text-sm text-ink-3">{tx(`ნაჩვენებია ${shown} / ${results.length}`, `Showing ${shown} of ${results.length}`)}</p>
                    <button type="button" onClick={() => setShown((n) => n + PAGE)} className="min-h-12 rounded-full border-[1.5px] border-ink px-6 font-semibold text-ink hover:bg-paper-2">
                      {tx("მეტის ჩვენება", "Show more")}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <Overlay open={drawer} onClose={() => setDrawer(false)} labelledBy="filters-title" variant="drawer-left">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 id="filters-title" className="font-display text-lg font-bold">{tx("ფილტრები", "Filters")}</h2>
          <button type="button" onClick={() => setDrawer(false)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-paper-2" aria-label={tx("დახურვა", "Close")}>
            <CloseIcon />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{panel}</div>
        <div className="flex gap-2 border-t border-line p-4">
          {active > 0 && (
            <button type="button" onClick={clearAll} className="min-h-12 rounded-full border border-ink/20 px-4 text-sm font-semibold text-ink">
              {tx("გასუფთავება", "Clear")}
            </button>
          )}
          <button type="button" onClick={() => setDrawer(false)} className="min-h-12 flex-1 rounded-full bg-buy px-4 text-sm font-semibold text-night hover:bg-buy-600">
            {tx(`ნახე ${results.length} პროდუქტი`, `Show ${results.length} products`)}
          </button>
        </div>
      </Overlay>
    </div>
  );
}

function EmptyScope({ search, q }: { search?: boolean; q?: string }) {
  const { lang, tx } = useStore();
  return (
    <div className="mt-8 flex flex-col items-center gap-3 rounded-[28px] border border-dashed border-line bg-card px-6 py-14 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-paper-2 text-ink-3"><SearchIcon size={28} /></span>
      <p className="font-display text-xl font-bold">
        {search ? (q ? tx("ვერაფერი მოიძებნა", "No results found") : tx("რას ეძებ?", "What are you looking for?")) : tx("აქ პროდუქტები მალე დაემატება", "Products are coming soon")}
      </p>
      <p className="max-w-md text-sm text-ink-3">
        {search ? tx("სცადე სხვა სიტყვა ან ერთ-ერთი პოპულარული ძიება.", "Try another word or one of these popular searches.") : tx("ამ კატეგორიაში ჯერ პროდუქტი არ არის. ნახე სხვა კატეგორიები ან დღის შეთავაზებები.", "There's nothing in this category yet. Browse other categories or today's deals.")}
      </p>
      <div className="mt-1 flex flex-wrap justify-center gap-2">
        {search ? (
          POPULAR_SEARCHES[lang].map((s) => (
            <Link key={s} href={`/search?q=${encodeURIComponent(s)}`} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-2 hover:border-azul hover:text-azul">{s}</Link>
          ))
        ) : (
          <Link href="/deals" className="inline-flex min-h-12 items-center rounded-full bg-buy px-5 text-sm font-semibold text-night hover:bg-buy-600">{tx("დღის შეთავაზებები", "Today's deals")}</Link>
        )}
      </div>
    </div>
  );
}
