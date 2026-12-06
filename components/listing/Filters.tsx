"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { StarIcon } from "@/components/ui/icons";
import type { Filters as F } from "@/lib/listing";
import { getNode } from "@/lib/taxonomy";
import type { Product } from "@/lib/types";

type Props = {
  filters: F;
  onChange: (f: F) => void;
  /** Products in scope before filters, used for options and counts. */
  base: Product[];
  /** Narrower categories to offer (ids). */
  subOptions: string[];
};

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-line py-4 first:pt-0 last:border-0">
      <legend className="mb-2 text-sm font-bold text-ink">{title}</legend>
      {children}
    </fieldset>
  );
}

function Check({ checked, onChange, label, count }: { checked: boolean; onChange: (v: boolean) => void; label: string; count?: number }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-1 text-sm text-ink hover:bg-paper-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 shrink-0 accent-[var(--color-ink)]" />
      <span className="min-w-0 flex-1">{label}</span>
      {count !== undefined && <span className="text-xs text-ink-3">{count}</span>}
    </label>
  );
}

export function FiltersPanel({ filters, onChange, base, subOptions }: Props) {
  const { lang, tx } = useStore();
  const set = (patch: Partial<F>) => onChange({ ...filters, ...patch });
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [min, setMin] = useState(filters.min?.toString() ?? "");
  const [max, setMax] = useState(filters.max?.toString() ?? "");
  useEffect(() => { setMin(filters.min?.toString() ?? ""); setMax(filters.max?.toString() ?? ""); }, [filters.min, filters.max]);

  const brands = [...base.reduce((m, p) => m.set(p.brand, (m.get(p.brand) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const shownBrands = showAllBrands ? brands : brands.slice(0, 8);
  const prices = base.map((p) => p.price);
  const lo = prices.length ? Math.floor(Math.min(...prices)) : 0;
  const hi = prices.length ? Math.ceil(Math.max(...prices)) : 0;
  const hasRatings = base.some((p) => p.rating !== undefined);
  const priceError = min && max && Number(min) > Number(max);

  function applyPrice() {
    if (priceError) return;
    const toNum = (v: string) => (v.trim() === "" || Number.isNaN(Number(v)) ? undefined : Math.max(0, Number(v)));
    set({ min: toNum(min), max: toNum(max) });
  }

  return (
    <div>
      {subOptions.length > 0 && (
        <Group title={tx("კატეგორია", "Category")}>
          <div role="radiogroup" className="space-y-0.5">
            {[undefined, ...subOptions].map((id) => {
              const label = id ? getNode(id)?.name[lang] ?? id : tx("ყველა", "All");
              const selected = filters.sub === id;
              return (
                <button
                  key={id ?? "all"}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => set({ sub: id })}
                  className={`flex min-h-11 w-full items-center rounded-lg px-2 text-left text-sm ${selected ? "bg-ink font-semibold text-white" : "text-ink hover:bg-paper-2"}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </Group>
      )}

      <Group title={tx("ფასი, ₾", "Price, ₾")}>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            applyPrice();
          }}
        >
          <label className="min-w-0 flex-1 text-xs text-ink-3">
            {tx("დან", "From")}
            <input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/[^\d.]/g, ""))} onBlur={applyPrice} placeholder={String(lo)} aria-invalid={Boolean(priceError)} className="mt-1 h-11 w-full rounded-xl border border-line bg-card px-3 text-sm text-ink focus:border-azul focus:outline-none" />
          </label>
          <span className="pb-3 text-ink-3" aria-hidden="true">–</span>
          <label className="min-w-0 flex-1 text-xs text-ink-3">
            {tx("მდე", "To")}
            <input inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/[^\d.]/g, ""))} onBlur={applyPrice} placeholder={String(hi)} aria-invalid={Boolean(priceError)} className="mt-1 h-11 w-full rounded-xl border border-line bg-card px-3 text-sm text-ink focus:border-azul focus:outline-none" />
          </label>
          <button type="submit" className="h-11 rounded-xl bg-buy px-3 text-sm font-semibold text-night hover:bg-buy-600">OK</button>
        </form>
        {priceError && <p className="mt-1.5 text-xs text-carmine" role="alert">{tx("„დან“ უნდა იყოს „მდე“-ზე ნაკლები", "“From” must be less than “To”")}</p>}
      </Group>

      {brands.length > 1 && (
        <Group title={tx("ბრენდი", "Brand")}>
          {shownBrands.map(([b, n]) => (
            <Check key={b} label={b} count={n} checked={filters.brands.includes(b)} onChange={(v) => set({ brands: v ? [...filters.brands, b] : filters.brands.filter((x) => x !== b) })} />
          ))}
          {brands.length > 8 && (
            <button type="button" onClick={() => setShowAllBrands((s) => !s)} className="mt-1 min-h-11 text-sm font-semibold text-azul hover:underline">
              {showAllBrands ? tx("ნაკლების ჩვენება", "Show fewer") : tx(`ყველა ბრენდი (${brands.length})`, `All brands (${brands.length})`)}
            </button>
          )}
        </Group>
      )}

      <Group title={tx("ხელმისაწვდომობა", "Availability")}>
        <Check label={tx("მხოლოდ მარაგში", "In stock only")} count={base.filter((p) => p.stock > 0).length} checked={filters.inStock} onChange={(v) => set({ inStock: v })} />
        <Check label={tx("ფასდაკლებით", "On sale")} count={base.filter((p) => p.oldPrice && p.oldPrice > p.price).length} checked={filters.sale} onChange={(v) => set({ sale: v })} />
        <Check label={tx("დამზადებულია საქართველოში", "Made in Georgia")} count={base.filter((p) => p.madeInGeorgia).length} checked={filters.georgian} onChange={(v) => set({ georgian: v })} />
      </Group>

      {hasRatings && (
        <Group title={tx("შეფასება (სადემო)", "Rating (demo)")}>
          <div role="radiogroup" className="space-y-0.5">
            {[undefined, 4, 3].map((r) => (
              <label key={r ?? 0} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-1 text-sm text-ink hover:bg-paper-2">
                <input type="radio" name="rating" checked={filters.rating === r} onChange={() => set({ rating: r })} className="h-5 w-5 accent-[var(--color-ink)]" />
                {r ? (
                  <span className="flex items-center gap-1">
                    <StarIcon size={15} className="text-star" /> {r}+ {tx("და მეტი", "& up")}
                  </span>
                ) : (
                  tx("ნებისმიერი", "Any")
                )}
              </label>
            ))}
          </div>
        </Group>
      )}
    </div>
  );
}
