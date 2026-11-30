"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductImage } from "@/components/product/ProductImage";
import { newDraftId } from "@/components/market/useMarket";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { formatPrice } from "@/lib/format";
import { LOW_STOCK, sellerProducts } from "@/lib/marketplace";
import { NODES, childrenOf, getNode, topOf } from "@/lib/taxonomy";
import type { Product } from "@/lib/types";
import { useSellerBoard } from "./StoreShell";
import { EmptyState, PageHeader, Panel, btnPrimary, btnSecondary, input } from "./ui";

type StockFilter = "all" | "low" | "out" | "hidden";

export function StoreProducts() {
  const { seller, products: all, state, update } = useSellerBoard();
  const { lang, tx, showToast } = useStore();
  const params = useSearchParams();
  const [stock, setStock] = useState<StockFilter>((["low", "out", "hidden"].includes(params.get("stock") ?? "") ? params.get("stock") : "all") as StockFilter);
  const [query, setQuery] = useState("");
  const products = useMemo(() => sellerProducts(seller.id, all), [all, seller.id]);
  const hidden = (id: string) => !!state.productEdits[id]?.hidden;
  const q = query.trim().toLowerCase();
  const list = products.filter((p) =>
    (stock === "all" || (stock === "low" && p.stock > 0 && p.stock <= LOW_STOCK) || (stock === "out" && p.stock === 0) || (stock === "hidden" && hidden(p.id))) &&
    (!q || `${p.name.ka} ${p.name.en} ${p.brand} ${p.sku ?? ""}`.toLowerCase().includes(q)));
  const drafts = state.drafts.filter((d) => d.sellerId === seller.id);
  const counts = {
    all: products.length,
    low: products.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK).length,
    out: products.filter((p) => p.stock === 0).length,
    hidden: products.filter((p) => hidden(p.id)).length,
  };
  const FILTERS: { id: StockFilter; label: string }[] = [
    { id: "all", label: tx("ყველა", "All") }, { id: "low", label: tx("იწურება", "Low") },
    { id: "out", label: tx("ამოწურული", "Sold out") }, { id: "hidden", label: tx("დამალული", "Hidden") },
  ];

  function save(p: Product, price: number, qty: number, hide: boolean) {
    update((s) => ({ ...s, productEdits: { ...s.productEdits, [p.id]: { price, stock: qty, hidden: hide } } }));
    showToast({ message: tx(`„${p.name.ka}“ განახლდა`, `${p.name.en} updated`) });
  }

  return (
    <>
      <PageHeader title={tx("პროდუქტები", "Products")}
        intro={tx("ფასი, მარაგი და ხილვადობა. ცვლილებები ამ დაფაზე ჩანს; ვიტრინა სერვერის მიერთების შემდეგ განახლდება.", "Price, stock and visibility. Changes show on this board; the storefront updates once the server is connected.")}
        action={<Link href="/store/products/new" className={btnPrimary}><PlusIcon size={16} />{tx("ახალი პროდუქტი", "New product")}</Link>} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-card p-1" role="group" aria-label={tx("მარაგის ფილტრი", "Filter by stock")}>
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={stock === f.id} onClick={() => setStock(f.id)}
              className={`min-h-10 shrink-0 rounded-full px-3.5 text-sm transition ${stock === f.id ? "bg-ink font-semibold text-white" : "text-ink-2 hover:text-ink"}`}>
              {f.label} <span className={stock === f.id ? "text-white/70" : "text-ink-3"}>{counts[f.id]}</span>
            </button>
          ))}
        </div>
        <label className="min-w-0 flex-1 basis-56">
          <span className="sr-only">{tx("პროდუქტის ძებნა", "Search products")}</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tx("სახელი, ბრენდი ან SKU", "Name, brand or SKU")} className={input} />
        </label>
      </div>

      {list.length ? (
        <ul className="grid gap-3">
          {list.map((p) => <ProductRow key={`${p.id}-${p.price}-${p.stock}-${hidden(p.id)}`} product={p} hidden={hidden(p.id)} onSave={save} />)}
        </ul>
      ) : (
        <EmptyState title={tx("პროდუქტი ვერ მოიძებნა", "No products match")} text={tx("სცადეთ სხვა ფილტრი ან სიტყვა.", "Try another filter or word.")}
          action={<button type="button" onClick={() => { setStock("all"); setQuery(""); }} className={btnSecondary}>{tx("ფილტრების გასუფთავება", "Clear filters")}</button>} />
      )}

      {drafts.length > 0 && (
        <Panel className="mt-8" title={tx("გაგზავნილი პროდუქტები", "Submitted products")}>
          <ul className="divide-y divide-line">
            {drafts.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{d.name[lang] || d.name.ka}</span>
                  <span className="block text-sm text-ink-3">{getNode(d.category)?.name[lang]} · {formatPrice(d.price, lang)} · {tx(`${d.stock} ც.`, `${d.stock} units`)}</span>
                </span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${d.review === "approved" ? "bg-mint-50 text-leaf" : d.review === "rejected" ? "bg-rose-50 text-rose-700" : "bg-ochre-50 text-ochre-700"}`}>
                  {d.review === "approved" ? tx("დამტკიცებული", "Approved") : d.review === "rejected" ? tx("უარყოფილი", "Declined") : tx("განხილვაში", "In review")}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}

function ProductRow({ product: p, hidden, onSave }: { product: Product; hidden: boolean; onSave: (p: Product, price: number, stock: number, hidden: boolean) => void }) {
  const { lang, tx } = useStore();
  const [price, setPrice] = useState(String(p.price));
  const [qty, setQty] = useState(p.stock);
  const [hide, setHide] = useState(hidden);
  const priceNum = Number(price);
  const priceOk = price.trim() !== "" && Number.isFinite(priceNum) && priceNum > 0 && priceNum <= 10_000_000;
  const dirty = priceNum !== p.price || qty !== p.stock || hide !== hidden;
  const id = `p-${p.id}`;

  return (
    <li className={`min-w-0 rounded-2xl border border-line bg-card p-4 shadow-card ${hide ? "opacity-75" : ""}`}>
      <div className="flex min-w-0 items-start gap-3">
        <ProductImage src={p.image} alt="" sizes="64px" className="h-16 w-16 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{p.name[lang]}</p>
          <p className="text-sm text-ink-3">{p.brand} · {p.sku ?? p.id} · {getNode(p.category)?.name[lang]}</p>
          <p className="mt-1 text-sm">
            {p.stock === 0 ? <span className="font-medium text-carmine">{tx("ამოიწურა", "Sold out")}</span>
              : p.stock <= LOW_STOCK ? <span className="font-medium text-ochre-700">{tx(`იწურება: ${p.stock} ც.`, `Low: ${p.stock} left`)}</span>
              : <span className="text-leaf">{tx(`მარაგშია: ${p.stock} ც.`, `In stock: ${p.stock}`)}</span>}
            {hidden && <span className="ml-2 text-ink-3">· {tx("დამალულია", "Hidden")}</span>}
          </p>
        </div>
      </div>
      <form className="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-end gap-3 sm:flex sm:flex-wrap"
        onSubmit={(e: FormEvent) => { e.preventDefault(); if (priceOk && dirty) onSave(p, Math.round(priceNum * 100) / 100, qty, hide); }}>
        <div className="grid gap-1 sm:w-36">
          <label htmlFor={`${id}-price`} className="text-xs font-medium text-ink-2">{tx("ფასი, ₾", "Price, ₾")}</label>
          <input id={`${id}-price`} type="number" inputMode="decimal" min="0.01" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} aria-invalid={!priceOk} className={`${input} ${priceOk ? "" : "border-carmine"}`} />
        </div>
        <div className="grid gap-1">
          <span id={`${id}-stock-l`} className="text-xs font-medium text-ink-2">{tx("მარაგი", "Stock")}</span>
          <div className="flex items-center rounded-xl border border-line" role="group" aria-labelledby={`${id}-stock-l`}>
            <button type="button" onClick={() => setQty((n) => Math.max(0, n - 1))} disabled={qty === 0} aria-label={tx("შემცირება", "Decrease")} className="grid h-11 w-11 shrink-0 place-items-center text-ink-2 disabled:opacity-40"><MinusIcon size={16} /></button>
            <input type="number" inputMode="numeric" min="0" max="1000000" value={qty} aria-label={tx("მარაგის რაოდენობა", "Units in stock")} onChange={(e) => setQty(Math.max(0, Math.min(1_000_000, Math.floor(Number(e.target.value) || 0))))} className="h-11 w-full min-w-0 bg-transparent text-center text-base sm:w-16 sm:text-sm" />
            <button type="button" onClick={() => setQty((n) => n + 1)} aria-label={tx("გაზრდა", "Increase")} className="grid h-11 w-11 shrink-0 place-items-center text-ink-2"><PlusIcon size={16} /></button>
          </div>
        </div>
        <label className="col-span-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm sm:col-span-1">
          <input type="checkbox" checked={!hide} onChange={(e) => setHide(!e.target.checked)} className="h-5 w-5 accent-azul" />
          {tx("ჩანს მაღაზიაში", "Visible in shop")}
        </label>
        <button type="submit" disabled={!dirty || !priceOk} className={`${btnPrimary} col-span-2 sm:col-span-1 sm:ml-auto`}>{tx("შენახვა", "Save")}</button>
      </form>
      {!priceOk && <p className="mt-2 text-sm text-carmine">{tx("ფასი უნდა იყოს 0-ზე მეტი.", "Price must be more than 0.")}</p>}
    </li>
  );
}

// ------------------------------------------------------------------ new product

export function NewProduct() {
  const { seller, update } = useSellerBoard();
  const { lang, tx, showToast } = useStore();
  const router = useRouter();
  const options = useMemo(() => {
    const tops = seller.departments.length ? seller.departments : NODES.filter((n) => !n.parent).map((n) => n.id);
    return NODES.filter((n) => tops.includes(topOf(n.id)) && childrenOf(n.id).length === 0);
  }, [seller.departments]);
  const [f, setF] = useState({ nameKa: "", nameEn: "", brand: "", category: options[0]?.id ?? "", price: "", oldPrice: "", stock: "1", description: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f, v: string) => { setF((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };

  function submit(e: FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    const price = Number(f.price), old = Number(f.oldPrice), stock = Number(f.stock);
    if (f.nameKa.trim().length < 3) err.nameKa = tx("მიუთითეთ სახელი ქართულად (მინ. 3 სიმბოლო).", "Enter the Georgian name (at least 3 characters).");
    if (!f.brand.trim()) err.brand = tx("მიუთითეთ ბრენდი ან მწარმოებელი.", "Enter the brand or maker.");
    if (!getNode(f.category)) err.category = tx("აირჩიეთ კატეგორია.", "Choose a category.");
    if (!(price > 0 && price <= 10_000_000)) err.price = tx("ფასი უნდა იყოს 0-ზე მეტი.", "Price must be more than 0.");
    if (f.oldPrice.trim() && !(old > price)) err.oldPrice = tx("ძველი ფასი ახალზე მეტი უნდა იყოს, ან დატოვეთ ცარიელი.", "The old price must be higher than the price, or leave it blank.");
    if (!(Number.isInteger(stock) && stock >= 0 && stock <= 1_000_000)) err.stock = tx("მარაგი მთელი რიცხვი უნდა იყოს.", "Stock must be a whole number.");
    if (f.description.trim().length < 20) err.description = tx("აღწერა მინიმუმ 20 სიმბოლო.", "Write at least 20 characters.");
    setErrors(err);
    const keys = Object.keys(err);
    if (keys.length) { document.getElementById(`n-${keys[0]}`)?.focus(); return; }
    update((s) => ({ ...s, drafts: [{ id: newDraftId(), sellerId: seller.id, name: { ka: f.nameKa.trim(), en: f.nameEn.trim() }, brand: f.brand.trim(),
      category: f.category, price: Math.round(price * 100) / 100, stock, description: f.description.trim(), createdAt: Date.now(), review: "pending" }, ...s.drafts] }));
    showToast({ message: tx("პროდუქტი გაიგზავნა განსახილველად", "Product sent for review") });
    router.push("/store/products");
  }

  const errorList = Object.entries(errors).filter(([, v]) => v);
  const fld = (k: keyof typeof f, label: string, props: Record<string, string> = {}, hint?: string) => (
    <div className="grid gap-1.5">
      <label htmlFor={`n-${k}`} className="text-sm font-medium">{label}</label>
      <input id={`n-${k}`} value={f[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errors[k]} aria-describedby={[hint && `h-${k}`, errors[k] && `ne-${k}`].filter(Boolean).join(" ") || undefined} className={`${input} ${errors[k] ? "border-carmine" : ""}`} {...props} />
      {hint && <p id={`h-${k}`} className="text-xs text-ink-3">{hint}</p>}
      {errors[k] && <p id={`ne-${k}`} className="text-sm text-carmine">{errors[k]}</p>}
    </div>
  );

  return (
    <>
      <PageHeader title={tx("ახალი პროდუქტი", "New product")} intro={tx("პროდუქტი გამოჩნდება მას შემდეგ, რაც ადმინისტრატორი დაამტკიცებს.", "Your product goes live once an administrator approves it.")} />
      <form onSubmit={submit} noValidate className="grid max-w-2xl gap-6">
        {errorList.length > 1 && (
          <div role="alert" className="rounded-2xl border border-carmine/30 bg-rose-50 p-4 text-sm text-rose-700">
            <p className="font-semibold">{tx(`შესასწორებელია ${errorList.length} ველი:`, `${errorList.length} fields need fixing:`)}</p>
            <ul className="mt-1 list-disc pl-5">{errorList.map(([k, v]) => <li key={k}><a href={`#n-${k}`} className="underline">{v}</a></li>)}</ul>
          </div>
        )}
        <Panel title={tx("ძირითადი", "Basics")}>
          <div className="grid gap-4">
            {fld("nameKa", tx("სახელი ქართულად", "Name in Georgian"), { lang: "ka", maxLength: "200" })}
            {fld("nameEn", tx("სახელი ინგლისურად (არასავალდებულო)", "Name in English (optional)"), { lang: "en", maxLength: "200" })}
            <div className="grid gap-4 sm:grid-cols-2">
              {fld("brand", tx("ბრენდი", "Brand"), { maxLength: "120" })}
              <div className="grid gap-1.5">
                <label htmlFor="n-category" className="text-sm font-medium">{tx("კატეგორია", "Category")}</label>
                <select id="n-category" value={f.category} onChange={(e) => set("category", e.target.value)} className={input}>
                  {options.map((n) => <option key={n.id} value={n.id}>{n.path[lang]}</option>)}
                </select>
                {errors.category && <p className="text-sm text-carmine">{errors.category}</p>}
              </div>
            </div>
          </div>
        </Panel>
        <Panel title={tx("ფასი და მარაგი", "Price and stock")}>
          <div className="grid gap-4 sm:grid-cols-3">
            {fld("price", tx("ფასი, ₾", "Price, ₾"), { type: "number", inputMode: "decimal", min: "0.01", step: "0.01" })}
            {fld("oldPrice", tx("ძველი ფასი, ₾", "Old price, ₾"), { type: "number", inputMode: "decimal", min: "0.01", step: "0.01" }, tx("ფასდაკლებისთვის", "For a sale"))}
            {fld("stock", tx("მარაგი", "Stock"), { type: "number", inputMode: "numeric", min: "0", step: "1" })}
          </div>
          {Number(f.price) > 0 && (
            <p className="mt-4 rounded-xl bg-paper-2 px-3 py-2 text-sm text-ink-2">
              {tx(`${seller.commission}% საკომისიოს შემდეგ მიიღებთ ${formatPrice(Math.round(Number(f.price) * (100 - seller.commission)) / 100, lang)} თითო გაყიდვიდან.`,
                `After the ${seller.commission}% commission you get ${formatPrice(Math.round(Number(f.price) * (100 - seller.commission)) / 100, lang)} per sale.`)}
            </p>
          )}
        </Panel>
        <Panel title={tx("აღწერა", "Description")}>
          <label htmlFor="n-description" className="sr-only">{tx("აღწერა", "Description")}</label>
          <textarea id="n-description" rows={5} value={f.description} onChange={(e) => set("description", e.target.value)} aria-invalid={!!errors.description} aria-describedby={errors.description ? "ne-description" : undefined}
            placeholder={tx("მასალა, ზომა, რა შედის კომპლექტში…", "Material, size, what's in the box…")} className={`${input} py-2.5 ${errors.description ? "border-carmine" : ""}`} />
          {errors.description && <p id="ne-description" className="mt-1.5 text-sm text-carmine">{errors.description}</p>}
          <p className="mt-3 text-sm text-ink-3">{tx("ფოტოების ატვირთვა სერვერის მიერთების შემდეგ დაემატება.", "Photo upload arrives with the server connection.")}</p>
        </Panel>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className={btnPrimary}>{tx("განსახილველად გაგზავნა", "Send for review")}</button>
          <Link href="/store/products" className={btnSecondary}>{tx("გაუქმება", "Cancel")}</Link>
        </div>
      </form>
    </>
  );
}
