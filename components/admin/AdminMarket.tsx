"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { DISTRICTS, getDistrict } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import {
  OPEN_STATUSES, ORDER_STATUSES, STATUS_LABEL, commissionFor, countsAsSale, dailySales, round,
  type MarketOrder, type OrderStatus,
} from "@/lib/marketplace";
import { PROMOS } from "@/lib/promo";
import { getNode } from "@/lib/taxonomy";
import type { Lang } from "@/lib/types";
import type { useMarket } from "@/components/market/useMarket";
import s from "./admin.module.css";

/**
 * Marketplace sections of the admin board. Orders, shops and payouts are demo
 * data; decisions made here are kept in this browser only (see useMarket).
 */

/** In the shared sandbox the admin board passes server orders and a reload function. */
type Market = ReturnType<typeof useMarket> & { reloadOrders?: () => Promise<void> };
const DAY = 86_400_000;
const KA_MONTHS = ["იან", "თებ", "მარ", "აპრ", "მაი", "ივნ", "ივლ", "აგვ", "სექ", "ოქტ", "ნოე", "დეკ"];
const KA_MONTHS_LONG = ["იანვარი", "თებერვალი", "მარტი", "აპრილი", "მაისი", "ივნისი", "ივლისი", "აგვისტო", "სექტემბერი", "ოქტომბერი", "ნოემბერი", "დეკემბერი"];

/** Date and time in Tbilisi (UTC+4), formatted by hand so ka and en match on every device. */
function when(t: number, lang: Lang) {
  const d = new Date(t + 4 * 3600_000);
  const hm = `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
  return lang === "ka" ? `${d.getUTCDate()} ${KA_MONTHS[d.getUTCMonth()]}, ${hm}` : `${d.getUTCDate()} ${d.toLocaleString("en-GB", { timeZone: "UTC", month: "short" })}, ${hm}`;
}
function dayLong(t: number, lang: Lang) {
  const d = new Date(t + 4 * 3600_000);
  return lang === "ka" ? `${d.getUTCDate()} ${KA_MONTHS_LONG[d.getUTCMonth()]}` : `${d.getUTCDate()} ${d.toLocaleString("en-GB", { timeZone: "UTC", month: "long" })}`;
}
function monthYear(iso: string, lang: Lang) {
  const d = new Date(iso);
  return lang === "ka" ? `${KA_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` : d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { lang } = useStore();
  const cls = status === "new" ? s.lowBadge : status === "delivered" ? s.stockBadge : status === "cancelled" || status === "returned" ? s.outBadge : status === "courier" ? s.skyBadge : s.sourceBadge;
  return <span className={cls}>{STATUS_LABEL[status][lang]}</span>;
}

export function DemoNote({ children }: { children: React.ReactNode }) {
  const { tx } = useStore();
  return <div className={s.banner}><strong>{tx("დემო მონაცემები", "Demo data")}</strong><span>{children}</span></div>;
}

// ------------------------------------------------------------------ overview

export function MarketOverview({ market, go }: { market: Market; go: (view: "Orders" | "Sellers") => void }) {
  const { lang, tx } = useStore();
  const money = (n: number) => formatPrice(n, lang);
  const { orders, now, sellers } = market;
  if (!now) return null;
  const month = orders.filter((o) => o.createdAt >= now - 30 * DAY);
  const sales = month.filter(countsAsSale);
  const gmv = round(sales.reduce((n, o) => n + o.itemsTotal, 0));
  const commission = round(sales.reduce((n, o) => n + commissionFor(o), 0));
  const open = orders.filter((o) => OPEN_STATUSES.includes(o.status));
  const pending = sellers.filter((x) => x.status === "pending");
  const days = dailySales(orders, now, 14);
  const peak = Math.max(1, ...days.map((d) => d.total));
  return <>
    <section className={s.stats} aria-label={tx("მარკეტის სტატისტიკა, ბოლო 30 დღე", "Marketplace statistics, last 30 days")}>
      {[
        { label: tx("გაყიდვები (30 დღე)", "Sales (30 days)"), value: money(gmv), note: tx(`${sales.length} შეკვეთა`, `${sales.length} orders`), color: "sky", act: () => go("Orders") },
        { label: tx("საკომისიო", "Commission earned"), value: money(commission), note: tx("მარკეტის შემოსავალი", "Marketplace fee"), color: "mint", act: () => go("Sellers") },
        { label: tx("ღია შეკვეთები", "Open orders"), value: String(open.length), note: tx("ჯერ არ მიტანილა", "Not yet delivered"), color: "ochre", act: () => go("Orders") },
        { label: tx("მაღაზიის განაცხადები", "Shop applications"), value: String(pending.length), note: pending.length ? tx("ელოდება განხილვას", "Waiting for review") : tx("ყველა განხილულია", "All reviewed"), color: "rose", act: () => go("Sellers") },
      ].map((x, i) => <button key={x.label} className={`${s.stat} ${s[x.color]} ${i < 2 ? s.statMoney : ""}`} onClick={x.act}><span>{x.label}</span><strong>{x.value}</strong><small>{x.note}</small></button>)}
    </section>
    <section className={s.panel} style={{ marginBottom: 24 }}>
      <div className={s.panelHeading}><div><h2>{tx("გაყიდვები, ბოლო 14 დღე", "Sales, last 14 days")}</h2><p className={s.muted}>{tx("პროდუქტების ღირებულება დღეში, გაუქმებული და დაბრუნებული შეკვეთების გარეშე", "Item value per day, excluding cancelled and returned orders")}</p></div><button className={s.textButton} onClick={() => go("Orders")}>{tx("შეკვეთების ნახვა", "View orders")}</button></div>
      <ol className={s.chart} aria-label={tx("გაყიდვები დღეების მიხედვით", "Daily sales")}>
        {days.map((d) => <li key={d.day} title={`${money(d.total)} · ${d.count}`}>
          <span className={s.chartBar} style={{ height: `${Math.max(3, (d.total / peak) * 100)}%` }} />
          <small aria-hidden="true">{new Date(d.day + 4 * 3600_000).getUTCDate()}</small>
          <span className={s.srOnly}>{dayLong(d.day, lang)}: {money(d.total)}, {tx(`${d.count} შეკვეთა`, `${d.count} orders`)}</span>
        </li>)}
      </ol>
    </section>
  </>;
}

// ------------------------------------------------------------------ orders

export function OrdersView({ market }: { market: Market }) {
  const { lang, tx } = useStore();
  const money = (n: number) => formatPrice(n, lang);
  const { orders, sellers, update } = market;
  const [status, setStatus] = useState<"all" | "open" | OrderStatus>("open");
  const [seller, setSeller] = useState("all");
  const [district, setDistrict] = useState("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(25);
  const sellerName = (id: string, l: Lang = lang) => sellers.find((x) => x.id === id)?.settings.name[l] ?? id;
  const filtered = useMemo(() => orders.filter((o) =>
    (status === "all" || (status === "open" ? OPEN_STATUSES.includes(o.status) : o.status === status)) &&
    (seller === "all" || o.sellerId === seller) && (district === "all" || o.districtId === district) &&
    `${o.id} ${o.customer} ${o.phone}`.toLowerCase().includes(query.trim().toLowerCase())), [orders, status, seller, district, query]);
  const total = round(filtered.filter(countsAsSale).reduce((n, o) => n + o.itemsTotal, 0));

  async function cancel(o: MarketOrder) {
    if (market.sharedCommerce) {
      if (!window.confirm(`გავაუქმოთ ${o.id}? მარაგი გათავისუფლდება და მყიდველი გაუქმებულ სტატუსს ნახავს.`)) return;
      const r = await fetch("/api/admin/orders", { method: "PATCH", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "cancel", id: o.id }) }).catch(() => null);
      if (!r?.ok) {
        const data = await r?.json().catch(() => ({})) ?? {};
        window.alert(r?.status === 409 && /courier/i.test(data.error ?? "") ? "შეკვეთის ნაწილი უკვე კურიერთანაა. მართეთ კურიერების გვერდიდან." : "გაუქმება ვერ მოხერხდა. განაახლეთ და სცადეთ თავიდან.");
      }
      await market.reloadOrders?.();
      return;
    }
    if (!window.confirm(tx(`გავაუქმოთ ${o.id}? რეალურ მარკეტზე მაღაზიას და მყიდველს ეცნობებოდა. დემოში ეს მხოლოდ ამ ბრაუზერში იცვლება.`, `Cancel ${o.id}? The shop and customer would be notified in a real marketplace. This demo only changes it in this browser.`))) return;
    update((st) => ({ ...st, orderStatus: { ...st.orderStatus, [o.id]: "cancelled" } }));
  }
  function exportCsv() {
    const head = lang === "ka"
      ? ["შეკვეთა", "თარიღი", "მაღაზია", "მყიდველი", "უბანი", "პროდუქტები", "ღირებულება (₾)", "მიტანა (₾)", "გადახდა", "სტატუსი"]
      : ["Order", "Placed", "Shop", "Customer", "District", "Items", "Item value (GEL)", "Delivery (GEL)", "Payment", "Status"];
    const rows = [head, ...filtered.map((o) => [o.id, new Date(o.createdAt).toISOString(), sellerName(o.sellerId), o.customer, getDistrict(o.districtId).name[lang],
      o.lines.map((l) => `${l.qty}× ${l.name[lang]}`).join("; "), o.itemsTotal, o.delivery,
      o.payment === "card" ? tx("ბარათი", "card") : tx("ნაღდი", "cash"), STATUS_LABEL[o.status][lang]])];
    const csv = "﻿" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "tbilisi-market-orders-demo.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const reset = () => setShown(25);

  return <section className={s.panel}>
    <div className={s.panelHeading}><div><h2>{tx("შეკვეთები", "Orders")} <span className={s.count}>{filtered.length}</span></h2><p className={s.muted}>{tx("თითო მწკრივი = ერთი მაღაზია. ორი მაღაზიის პროდუქტიანი შეკვეთა ორ მწკრივად ჩანს.", "One row per shop. A customer order with items from two shops shows as two rows.")}</p></div><button className={s.textButton} onClick={exportCsv} disabled={!filtered.length}>{tx("CSV ექსპორტი", "Export CSV")}</button></div>
    <div className={s.filters}>
      <label className={s.search}>{tx("ძებნა", "Search")}<input type="search" placeholder={tx("შეკვეთის ნომერი, მყიდველი ან ტელეფონი…", "Order number, customer or phone…")} value={query} onChange={(e) => { setQuery(e.target.value); reset(); }} /></label>
      <label>{tx("სტატუსი", "Status")}<select value={status} onChange={(e) => { setStatus(e.target.value as typeof status); reset(); }}><option value="open">{tx("ღია (მიუტანელი)", "Open (not delivered)")}</option><option value="all">{tx("ყველა სტატუსი", "All statuses")}</option>{ORDER_STATUSES.map((x) => <option key={x} value={x}>{STATUS_LABEL[x][lang]}</option>)}</select></label>
      <label>{tx("მაღაზია", "Shop")}<select value={seller} onChange={(e) => { setSeller(e.target.value); reset(); }}><option value="all">{tx("ყველა მაღაზია", "All shops")}</option>{sellers.filter((x) => x.status !== "pending").map((x) => <option key={x.id} value={x.id}>{x.settings.name[lang]}</option>)}</select></label>
      <label>{tx("უბანი", "District")}<select value={district} onChange={(e) => { setDistrict(e.target.value); reset(); }}><option value="all">{tx("ყველა უბანი", "All districts")}</option>{DISTRICTS.map((d) => <option key={d.id} value={d.id}>{d.name[lang]}</option>)}</select></label>
    </div>
    {filtered.length ? <div className={s.tableWrap}><table><caption className={s.srOnly}>{tx("მარკეტის შეკვეთები", "Marketplace orders")}</caption><thead><tr><th>{tx("შეკვეთა", "Order")}</th><th>{tx("მაღაზია", "Shop")}</th><th>{tx("პროდუქტები", "Items")}</th><th>{tx("ღირებულება", "Value")}</th><th>{tx("სტატუსი", "Status")}</th><th><span className={s.srOnly}>{tx("მოქმედებები", "Actions")}</span></th></tr></thead><tbody>
      {filtered.slice(0, shown).map((o) => <tr key={o.id}>
        <td><strong>{o.id}</strong>{o.origin === "browser" && <span className={s.skyBadge} style={{ marginLeft: 8 }}>{tx("ამ ბრაუზერიდან", "This browser")}</span>}<small>{when(o.createdAt, lang)} · {o.customer} · {getDistrict(o.districtId).name[lang]}</small></td>
        <td>{sellerName(o.sellerId)}</td>
        <td>{o.lines.map((l) => <small key={l.productId} style={{ marginTop: 0 }}>{l.qty}× {l.name[lang]}</small>)}</td>
        <td className={s.price}>{money(o.itemsTotal)}<small>{o.payment === "card" ? tx("ბარათი (დემო)", "Card (demo)") : tx("ნაღდი, მიტანისას", "Cash on delivery")}</small></td>
        <td><StatusBadge status={o.status} /></td>
        <td>{OPEN_STATUSES.includes(o.status) && o.status !== "courier" && <button className={s.editButton} onClick={() => void cancel(o)} aria-label={tx(`გაუქმება: ${o.id}`, `Cancel order ${o.id}`)}>{tx("გაუქმება", "Cancel")}</button>}</td>
      </tr>)}
    </tbody></table></div> : <div className={s.empty}><h3>{tx("შეკვეთა ვერ მოიძებნა", "No orders match these filters")}</h3><p>{tx("სცადეთ სხვა სტატუსი, მაღაზია ან უბანი.", "Try another status, shop or district.")}</p><button onClick={() => { setStatus("all"); setSeller("all"); setDistrict("all"); setQuery(""); }}>{tx("ფილტრების გასუფთავება", "Clear filters")}</button></div>}
    {filtered.length > shown && <div style={{ textAlign: "center", paddingTop: 18 }}><button className={s.editButton} onClick={() => setShown((n) => n + 25)}>{tx("კიდევ 25", "Show 25 more")}</button></div>}
    <p className={s.tableFooter}>{tx(`ნაჩვენებია ${Math.min(shown, filtered.length)} / ${filtered.length} · ამ შეკვეთების ღირებულება ${money(total)}`, `Showing ${Math.min(shown, filtered.length)} of ${filtered.length} orders · item value of these orders ${money(total)}`)}</p>
  </section>;
}

// ------------------------------------------------------------------ sellers

export function SellersView({ market }: { market: Market }) {
  const { lang, tx } = useStore();
  const money = (n: number) => formatPrice(n, lang);
  const { sellers, orders, products, update, state, now } = market;
  const month = orders.filter((o) => o.createdAt >= now - 30 * DAY && countsAsSale(o));
  const drafts = state.drafts.filter((d) => d.review === "pending");
  const setStatus = (id: string, status: "active" | "paused") => update((st) => ({ ...st, sellerStatus: { ...st.sellerStatus, [id]: status } }));
  const review = (id: string, review: "approved" | "rejected") => update((st) => ({ ...st, drafts: st.drafts.map((d) => d.id === id ? { ...d, review } : d) }));
  const order = { pending: 0, paused: 1, active: 2 };
  const list = [...sellers].sort((a, b) => order[a.status] - order[b.status]);

  return <>
    {drafts.length > 0 && <section className={s.panel} style={{ marginBottom: 24 }}>
      <div className={s.panelHeading}><div><h2>{tx("ახალი პროდუქტები განსახილველად", "New products to review")} <span className={s.count}>{drafts.length}</span></h2><p className={s.muted}>{tx("მაღაზიებმა გამყიდველის დაფიდან გამოგზავნეს. დემოში დამტკიცება ვიტრინაზე არ აქვეყნებს.", "Submitted by shops on their seller board. Approving here doesn’t publish to the storefront in this demo.")}</p></div></div>
      {drafts.map((d) => <div key={d.id} className={s.attentionRow}><span className={s.productInitial}>{d.brand.slice(0, 2)}</span><span><strong>{d.name[lang] || d.name.ka}</strong><small>{sellers.find((x) => x.id === d.sellerId)?.settings.name[lang]} · {getNode(d.category)?.name[lang] ?? d.category} · {money(d.price)} · {tx(`${d.stock} ც.`, `${d.stock} units`)}</small></span>
        <span className={s.rowActions}><button className={s.editButton} onClick={() => review(d.id, "rejected")}>{tx("უარყოფა", "Reject")}</button><button className={s.primary} onClick={() => review(d.id, "approved")}>{tx("დამტკიცება", "Approve")}</button></span></div>)}
    </section>}
    <section className={s.panel}>
      <div className={s.panelHeading}><div><h2>{tx("მაღაზიები", "Shops")} <span className={s.count}>{sellers.length}</span></h2><p className={s.muted}>{tx("დაამტკიცეთ განაცხადები, შეაჩერეთ მაღაზია და ნახეთ ბოლო 30 დღის შედეგები.", "Approve applications, pause a shop, and see each shop’s last 30 days.")}</p></div><Link className={s.textButton} href="/store">{tx("გამყიდველის დაფა", "Open seller board")}</Link></div>
      <div className={s.tableWrap}><table><caption className={s.srOnly}>{tx("მაღაზიები მარკეტზე", "Shops on the marketplace")}</caption><thead><tr><th>{tx("მაღაზია", "Shop")}</th><th>{tx("პროდუქტი", "Products")}</th><th>{tx("გაყიდვები (30 დღე)", "Sales (30 days)")}</th><th>{tx("საკომისიო", "Commission")}</th><th>{tx("სტატუსი", "Status")}</th><th><span className={s.srOnly}>{tx("მოქმედებები", "Actions")}</span></th></tr></thead><tbody>
        {list.map((x) => {
          const mine = month.filter((o) => o.sellerId === x.id);
          const gmv = round(mine.reduce((n, o) => n + o.itemsTotal, 0));
          const count = products.filter((p) => market.sellerIdFor(p) === x.id).length;
          const name = x.settings.name[lang];
          return <tr key={x.id}>
            <td><strong>{name}</strong><small>{x.owner} · {getDistrict(x.settings.districtId).name[lang]} · {tx(`წევრია ${monthYear(x.joined, lang)}-დან`, `joined ${monthYear(x.joined, lang)}`)}</small></td>
            <td>{count}</td>
            <td className={s.price}>{money(gmv)}<small>{tx(`${mine.length} შეკვეთა`, `${mine.length} orders`)}</small></td>
            <td>{x.commission}%<small>{money(round(mine.reduce((n, o) => n + commissionFor(o), 0)))}</small></td>
            <td><span className={x.status === "active" ? s.stockBadge : x.status === "pending" ? s.lowBadge : s.outBadge}>{x.status === "active" ? tx("აქტიური", "Active") : x.status === "pending" ? tx("განაცხადი", "Application") : tx("შეჩერებული", "Paused")}</span>{x.settings.vacation && x.status === "active" && <small>{tx("შვებულებაში", "On holiday")}</small>}</td>
            <td><span className={s.rowActions}>
              {x.status === "pending" && <><button className={s.editButton} onClick={() => setStatus(x.id, "paused")} aria-label={tx(`უარყოფა: ${name}`, `Decline ${name}`)}>{tx("უარყოფა", "Decline")}</button><button className={s.primary} onClick={() => setStatus(x.id, "active")} aria-label={tx(`დამტკიცება: ${name}`, `Approve ${name}`)}>{tx("დამტკიცება", "Approve")}</button></>}
              {x.status === "active" && <button className={s.editButton} onClick={() => setStatus(x.id, "paused")} aria-label={tx(`შეჩერება: ${name}`, `Pause ${name}`)}>{tx("შეჩერება", "Pause")}</button>}
              {x.status === "paused" && <button className={s.editButton} onClick={() => setStatus(x.id, "active")} aria-label={tx(`აღდგენა: ${name}`, `Reactivate ${name}`)}>{tx("აღდგენა", "Reactivate")}</button>}
            </span></td>
          </tr>;
        })}
      </tbody></table></div>
    </section>
  </>;
}

// ------------------------------------------------------------------ promos

export function PromosView({ market }: { market: Market }) {
  const { lang, tx } = useStore();
  const { orders, now } = market;
  const base = orders.filter((o) => o.createdAt >= now - 30 * DAY).length;
  return <section className={s.panel}>
    <div className={s.panelHeading}><div><h2>{tx("პრომოკოდები", "Promo codes")} <span className={s.count}>{PROMOS.length}</span></h2><p className={s.muted}>{tx("კოდები, რომლებსაც მყიდველები კალათაში იყენებენ. ისინი ", "Codes customers can enter in the cart. They’re configured in ")}<code>lib/promo.ts</code>{tx("-შია; აქედან რედაქტირება სერვერთან ერთად დაემატება.", "; editing them here comes with the server data source.")}</p></div></div>
    <div className={s.tableWrap}><table><caption className={s.srOnly}>{tx("პრომოკოდები", "Promo codes")}</caption><thead><tr><th>{tx("კოდი", "Code")}</th><th>{tx("ფასდაკლება", "Discount")}</th><th>{tx("მინიმალური შეკვეთა", "Minimum order")}</th><th>{tx("გამოყენება (30 დღე, დემო)", "Uses (30 days, demo)")}</th></tr></thead><tbody>
      {PROMOS.map((p, i) => <tr key={p.code}><td><strong style={{ fontFamily: "ui-monospace, monospace" }}>{p.code}</strong></td><td>{p.label[lang]}</td><td>{p.minSubtotal ? formatPrice(p.minSubtotal, lang) : tx("არ არის", "None")}</td><td>{Math.round(base * [0.18, 0.07, 0.11][i % 3])}</td></tr>)}
    </tbody></table></div>
  </section>;
}
