"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductImage } from "@/components/product/ProductImage";
import { ArrowRight, CheckIcon } from "@/components/ui/icons";
import { DISTRICTS, getDistrict } from "@/lib/delivery";
import { formatPrice, formatGeorgianPhone, isValidGeorgianMobile } from "@/lib/format";
import {
  LOW_STOCK, NEXT_STATUS, OPEN_STATUSES, commissionFor, countsAsSale, dailySales, payouts, round, sellerProducts, tbilisiMidnight,
  type MarketOrder, type OrderStatus,
} from "@/lib/marketplace";
import { PrepareShipment } from "./PrepareShipment";
import { useSellerBoard } from "./StoreShell";
import { EmptyState, PageHeader, Panel, Stat, StatusPill, btnPrimary, btnSecondary, clock, input, shortDate, timeAgo } from "./ui";

const DAY = 86_400_000;

function useMine() {
  const board = useSellerBoard();
  const orders = useMemo(() => board.orders.filter((o) => o.sellerId === board.seller.id), [board.orders, board.seller.id]);
  const products = useMemo(() => sellerProducts(board.seller.id, board.products), [board.products, board.seller.id]);
  return { ...board, orders, products };
}

const ACTION_LABEL: Partial<Record<OrderStatus, { ka: string; en: string }>> = {
  new: { ka: "დადასტურება", en: "Confirm order" },

};

function useAdvance() {
  const { update } = useSellerBoard();
  const { showToast, tx } = useStore();
  return async (o: MarketOrder, to?: OrderStatus) => {
    const next = to ?? NEXT_STATUS[o.status];
    if (!next || next === "packed") return;
    const saved = await update((s) => {
      if ((s.orderStatus[o.id] ?? o.status) !== o.status) return s;
      return { ...s, orderStatus: { ...s.orderStatus, [o.id]: next } };
    });
    if (!saved) return;
    showToast({
      message: next === "cancelled" ? tx(`${o.id} გაუქმდა`, `${o.id} cancelled`) : tx(`${o.id} განახლდა`, `${o.id} updated`),
    });
  };
}

// ------------------------------------------------------------------ overview

export function StoreOverview() {
  const { orders, products, seller, now } = useMine();
  const { lang, tx } = useStore();
  const advance = useAdvance();
  const today = tbilisiMidnight(now);
  const todays = orders.filter((o) => o.createdAt >= today && countsAsSale(o));
  const fresh = orders.filter((o) => o.status === "new");
  const low = products.filter((p) => p.stock <= LOW_STOCK).sort((a, b) => a.stock - b.stock);
  const next = payouts(orders, now).find((p) => p.status === "scheduled");
  const days = dailySales(orders, now, 14);
  const peak = Math.max(1, ...days.map((d) => d.total));
  const month = round(orders.filter((o) => o.createdAt >= now - 30 * DAY && countsAsSale(o)).reduce((n, o) => n + o.itemsTotal, 0));
  const first = seller.owner.split(" ")[0];

  return (
    <>
      <PageHeader title={tx(`გამარჯობა, ${first}`, `Hello, ${first}`)}
        intro={fresh.length ? tx(`${fresh.length} ახალი შეკვეთა ელოდება დადასტურებას.`, `${fresh.length} new ${fresh.length === 1 ? "order is" : "orders are"} waiting for you to confirm.`) : tx("ახალი შეკვეთები არ არის. ყველაფერი დადასტურებულია.", "No new orders. Everything is confirmed.")}
        action={<Link href="/store/products/new" className={btnPrimary}>{tx("პროდუქტის დამატება", "Add a product")}</Link>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={tx("დღევანდელი გაყიდვები", "Sales today")} value={formatPrice(round(todays.reduce((n, o) => n + o.itemsTotal, 0)), lang)} note={tx(`${todays.length} შეკვეთა`, `${todays.length} orders`)} tone="sky" href="/store/orders" />
        <Stat label={tx("დასადასტურებელი", "To confirm")} value={String(fresh.length)} note={tx("ახალი შეკვეთები", "New orders")} tone="ochre" href="/store/orders" />
        <Stat label={tx("შემდეგი გადახდა", "Next payout")} value={formatPrice(next?.net ?? 0, lang)} note={tx("სამშაბათს, დემო", "On Tuesday, demo")} tone="mint" href="/store/payouts" />
        <Stat label={tx("მარაგი იწურება", "Low stock")} value={String(low.length)} note={tx(`${LOW_STOCK} ერთეული ან ნაკლები`, `${LOW_STOCK} units or fewer`)} tone="rose" href="/store/products?stock=low" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel title={tx("ახალი შეკვეთები", "New orders")} action={<Link href="/store/orders" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-azul hover:underline">{tx("ყველა", "All orders")}<ArrowRight size={16} /></Link>}>
          {fresh.length ? (
            <ul className="divide-y divide-line">
              {fresh.slice(0, 4).map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{o.lines.map((l) => `${l.qty}× ${l.name[lang]}`).join(", ")}</span>
                    <span className="block text-sm text-ink-3">{o.id} · {getDistrict(o.districtId).name[lang]} · {timeAgo(o.createdAt, now, lang)}</span>
                  </span>
                  <span className="font-semibold">{formatPrice(o.itemsTotal, lang)}</span>
                  <button type="button" onClick={() => advance(o)} className={btnSecondary}>{tx("დადასტურება", "Confirm")}</button>
                </li>
              ))}
            </ul>
          ) : <EmptyState title={tx("ახალი შეკვეთა არ არის", "No new orders")} text={tx("ახალი შეკვეთა აქ გამოჩნდება. შეგიძლიათ თავად შეუკვეთოთ ვიტრინიდან და ნახოთ.", "New orders appear here. Try placing one from the storefront to see it arrive.")} />}
        </Panel>

        <Panel title={tx("მარაგი იწურება", "Running low")} action={<Link href="/store/products?stock=low" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-azul hover:underline">{tx("მარაგის განახლება", "Update stock")}<ArrowRight size={16} /></Link>}>
          {low.length ? (
            <ul className="divide-y divide-line">
              {low.slice(0, 5).map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <ProductImage src={p.image} alt="" sizes="44px" className="h-11 w-11 shrink-0 rounded-lg" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name[lang]}</span>
                  <span className={`shrink-0 text-sm font-semibold ${p.stock === 0 ? "text-carmine" : "text-ochre-700"}`}>{p.stock === 0 ? tx("ამოიწურა", "Sold out") : tx(`${p.stock} ც.`, `${p.stock} left`)}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState title={tx("მარაგი საკმარისია", "Stock looks good")} text={tx(`ყველა პროდუქტს ${LOW_STOCK}-ზე მეტი ერთეული აქვს.`, `Every product has more than ${LOW_STOCK} units.`)} />}
        </Panel>
      </div>

      <Panel className="mt-6" title={tx("ბოლო 14 დღე", "Last 14 days")} action={<span className="text-sm text-ink-3">{tx(`30 დღეში: ${formatPrice(month, lang)}`, `30 days: ${formatPrice(month, lang)}`)}</span>}>
        <ol className="grid h-40 grid-cols-[repeat(14,minmax(0,1fr))] items-end gap-1 sm:gap-2" aria-label={tx("გაყიდვები დღეების მიხედვით", "Sales by day")}>
          {days.map((d, i) => (
            <li key={d.day} className="flex h-full min-w-0 flex-col items-center justify-end gap-1.5">
              <span className={`block w-full max-w-9 rounded-t-md ${i === days.length - 1 ? "bg-azul" : "bg-sky"}`} style={{ height: `${Math.max(3, (d.total / peak) * 100)}%` }} aria-hidden="true" />
              <span className="text-[11px] text-ink-3" aria-hidden="true">{new Date(d.day + 4 * 3600_000).getUTCDate()}</span>
              <span className="sr-only">{shortDate(d.day, lang)}: {formatPrice(d.total, lang)}</span>
            </li>
          ))}
        </ol>
      </Panel>
    </>
  );
}

// ------------------------------------------------------------------ orders

type Tab = "new" | "open" | "done" | "all";

export function StoreOrders() {
  const { orders, now } = useMine();
  const { lang, tx } = useStore();
  const advance = useAdvance();
  const [tab, setTab] = useState<Tab>("new");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(20);
  const groups: Record<Tab, MarketOrder[]> = {
    new: orders.filter((o) => o.status === "new"),
    open: orders.filter((o) => OPEN_STATUSES.includes(o.status) && o.status !== "new"),
    done: orders.filter((o) => !OPEN_STATUSES.includes(o.status)),
    all: orders,
  };
  const q = query.trim().toLowerCase();
  const list = groups[tab].filter((o) => !q || `${o.id} ${o.customer}`.toLowerCase().includes(q));
  const TABS: { id: Tab; label: string }[] = [
    { id: "new", label: tx("ახალი", "New") },
    { id: "open", label: tx("მიმდინარე", "In progress") },
    { id: "done", label: tx("დასრულებული", "Completed") },
    { id: "all", label: tx("ყველა", "All") },
  ];

  function cancel(o: MarketOrder) {
    if (window.confirm(tx(`გავაუქმოთ ${o.id}? მომხმარებელს ეცნობება (დემო).`, `Cancel ${o.id}? The customer will be told (demo).`))) advance(o, "cancelled");
  }

  return (
    <>
      <PageHeader title={tx("შეკვეთები", "Orders")} intro={tx("დაადასტურეთ და მოამზადეთ ამანათი QuickShipper-ისთვის. ეს ლოკალური დემოა; კურიერი არ იჯავშნება.", "Confirm orders, then prepare each parcel for QuickShipper pickup. This is a local demo; no courier is booked.")} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-card p-1" role="group" aria-label={tx("სტატუსის ფილტრი", "Filter by status")}>
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => { setTab(t.id); setShown(20); }}
              className={`min-h-10 shrink-0 rounded-full px-3.5 text-sm transition ${tab === t.id ? "bg-ink font-semibold text-white" : "text-ink-2 hover:text-ink"}`}>
              {t.label} <span className={tab === t.id ? "text-white/70" : "text-ink-3"}>{groups[t.id].length}</span>
            </button>
          ))}
        </div>
        <label className="min-w-0 flex-1 basis-56">
          <span className="sr-only">{tx("შეკვეთის ძებნა", "Search orders")}</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tx("შეკვეთის ნომერი ან სახელი", "Order number or name")} className={input} />
        </label>
      </div>

      {list.length ? (
        <ul className="grid gap-3">
          {list.slice(0, shown).map((o) => {
            const d = getDistrict(o.districtId);
            const action = ACTION_LABEL[o.status];
            return (
              <li key={o.id} className="min-w-0 rounded-2xl border border-line bg-card p-4 shadow-card sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold">{o.id}{o.origin === "browser" && <span className="ml-2 rounded-full bg-sky-50 px-2 py-0.5 align-middle text-xs font-medium text-azul">{tx("ამ ბრაუზერიდან", "From this browser")}</span>}</p>
                    <p className="text-sm text-ink-3">{shortDate(o.createdAt, lang)}, {clock(o.createdAt)} · {timeAgo(o.createdAt, now, lang)}</p>
                  </div>
                  <StatusPill status={o.status} />
                </div>
                <ul className="mt-3 grid gap-1 text-sm">
                  {o.lines.map((l) => (
                    <li key={l.key ?? l.productId} className="flex justify-between gap-3"><span className="min-w-0">{l.qty} × {l.name[lang]}{l.variant && <span className="block text-xs text-ink-3">{Object.entries(l.variant).map(([k, v]) => `${k}: ${v}`).join(" · ")}</span>}{l.sku && <span className="block text-xs text-ink-3">SKU: {l.sku}</span>}</span><span className="shrink-0 text-ink-2">{formatPrice(l.qty * l.unitPrice, lang)}</span></li>
                  ))}
                </ul>
                <div className="mt-3 grid gap-x-6 gap-y-1 border-t border-line pt-3 text-sm text-ink-2 sm:grid-cols-3">
                  <span><span className="text-ink-3">{tx("მყიდველი:", "Customer:")}</span> {o.customer}</span>
                  <span><span className="text-ink-3">{tx("უბანი:", "District:")}</span> {d.name[lang]}</span>
                  <span><span className="text-ink-3">{tx("გადახდა:", "Payment:")}</span> {o.payment === "card" ? tx("ბარათი (დემო)", "Card (demo)") : tx("ნაღდი, კურიერთან", "Cash to courier")}</span>
                </div>
                {o.address && <p className="mt-2 text-sm text-ink-2">{o.address.street} {o.address.building}{o.address.apartment ? `, ${tx("ბინა", "apt.")} ${o.address.apartment}` : ""}{o.address.floor ? `, ${tx("სართული", "floor")} ${o.address.floor}` : ""} · {o.phone}{o.address.instructions && <span className="block">{o.address.instructions}</span>}</p>}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="font-semibold">{tx("ჯამი", "Total")} {formatPrice(o.itemsTotal, lang)}</p>
                  {(action || o.status === "new") && (
                    <div className="flex flex-wrap gap-2">
                      {o.status === "new" && <button type="button" onClick={() => cancel(o)} className={btnSecondary}>{tx("გაუქმება", "Cancel")}</button>}
                      {action && <button type="button" onClick={() => advance(o)} className={btnPrimary}><CheckIcon size={16} />{action[lang]}</button>}
                    </div>
                  )}
                </div>
                {(o.status === "confirmed" || o.status === "packed") && <PrepareShipment order={o} />}
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          title={q ? tx("შეკვეთა ვერ მოიძებნა", "No orders match your search") : tab === "new" ? tx("ახალი შეკვეთა არ არის", "No new orders") : tx("აქ ჯერ ცარიელია", "Nothing here yet")}
          text={q ? tx("შეამოწმეთ ნომერი ან სცადეთ სხვა ჩანართი.", "Check the number or try another tab.") : tx("ახალი შეკვეთები აქ გამოჩნდება.", "New orders will show up here.")}
          action={q ? <button type="button" onClick={() => setQuery("")} className={btnSecondary}>{tx("ძებნის გასუფთავება", "Clear search")}</button> : undefined} />
      )}
      {list.length > shown && <div className="mt-4 text-center"><button type="button" onClick={() => setShown((n) => n + 20)} className={btnSecondary}>{tx("მეტის ჩვენება", "Show more")}</button></div>}
    </>
  );
}

// ------------------------------------------------------------------ payouts

export function StorePayouts() {
  const { orders, seller, now } = useMine();
  const { lang, tx } = useStore();
  const list = payouts(orders, now);
  const scheduled = list.find((p) => p.status === "scheduled");
  const lastPaid = list.find((p) => p.status === "paid");
  const range = (a: number, b: number) => `${shortDate(a, lang)} – ${shortDate(b - DAY, lang)}`;
  const openValue = round(orders.filter((o) => OPEN_STATUSES.includes(o.status)).reduce((n, o) => n + o.itemsTotal - commissionFor(o), 0));

  return (
    <>
      <PageHeader title={tx("ანგარიშსწორება", "Payouts")} intro={tx(`მიტანილი შეკვეთების თანხა, ${seller.commission}% საკომისიოს გამოკლებით, ყოველ სამშაბათს ირიცხება.`, `Every Tuesday you're paid for last week's delivered orders, minus the ${seller.commission}% commission.`)} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label={tx("ამ კვირის გადახდა", "This week's payout")} value={formatPrice(scheduled?.net ?? 0, lang)} note={tx("დაგეგმილი, დემო", "Scheduled, demo")} tone="mint" />
        <Stat label={tx("გზაში", "On the way")} value={formatPrice(openValue, lang)} note={tx("ჯერ მიუტანელი შეკვეთები", "Orders not yet delivered")} tone="sky" />
        <Stat label={tx("ბოლო გადახდა", "Last payout")} value={formatPrice(lastPaid?.net ?? 0, lang)} note={lastPaid ? range(lastPaid.weekStart, lastPaid.weekEnd) : "—"} tone="ochre" />
      </div>

      <Panel className="mt-6" title={tx("კვირების მიხედვით", "By week")}>
        {list.length ? (
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[560px] text-left text-sm">
              <caption className="sr-only">{tx("გადახდები კვირების მიხედვით", "Payouts by week")}</caption>
              <thead className="text-xs text-ink-3">
                <tr className="border-b border-line">
                  <th className="px-4 py-2 font-medium sm:pl-0">{tx("კვირა", "Week")}</th>
                  <th className="px-4 py-2 font-medium">{tx("შეკვეთა", "Orders")}</th>
                  <th className="px-4 py-2 text-right font-medium">{tx("გაყიდვები", "Sales")}</th>
                  <th className="px-4 py-2 text-right font-medium">{tx("საკომისიო", "Commission")}</th>
                  <th className="px-4 py-2 text-right font-medium">{tx("თქვენ", "You get")}</th>
                  <th className="px-4 py-2 font-medium sm:pr-0">{tx("სტატუსი", "Status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 sm:pl-0">{range(p.weekStart, p.weekEnd)}</td>
                    <td className="px-4 py-3">{p.orders}</td>
                    <td className="px-4 py-3 text-right">{formatPrice(p.gross, lang)}</td>
                    <td className="px-4 py-3 text-right text-ink-3">−{formatPrice(p.commission, lang)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatPrice(p.net, lang)}</td>
                    <td className="px-4 py-3 sm:pr-0"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${p.status === "paid" ? "bg-mint-50 text-leaf" : "bg-ochre-50 text-ochre-700"}`}>{p.status === "paid" ? tx("ჩარიცხულია", "Paid") : tx("დაგეგმილი", "Scheduled")}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title={tx("გადახდები ჯერ არ არის", "No payouts yet")} text={tx("პირველი გადახდა მიტანილი შეკვეთის შემდეგ სამშაბათს გამოჩნდება.", "Your first payout appears the Tuesday after an order is delivered.")} />}
      </Panel>

      <Panel className="mt-6" title={tx("როგორ ითვლება", "How it's calculated")}>
        <ul className="grid gap-2 text-sm text-ink-2">
          <li>{tx("ითვლება მხოლოდ მიტანილი შეკვეთები. გაუქმებული და დაბრუნებული არ ითვლება.", "Only delivered orders count. Cancelled and returned orders don't.")}</li>
          <li>{tx(`საკომისიო: პროდუქტის ღირებულების ${seller.commission}%. მიტანის საფასური მარკეტის კურიერს რჩება.`, `Commission: ${seller.commission}% of item value. Delivery fees go to the marketplace courier.`)}</li>
          <li>{tx("ნაღდით გადახდილ შეკვეთებს კურიერი აგროვებს და იმავე გადახდაში ირიცხება.", "Cash orders are collected by the courier and included in the same payout.")}</li>
          <li>{tx("საბანკო ანგარიში დემოში არ ინახება. ნამდვილი რეკვიზიტები სერვერთან ერთად დაემატება.", "No bank account is stored in this demo. Real payout details come with the server.")}</li>
        </ul>
      </Panel>
    </>
  );
}

// ------------------------------------------------------------------ settings

export function StoreSettings() {
  const { seller, update } = useSellerBoard();
  const { lang, tx, showToast } = useStore();
  const st = seller.settings;
  const [form, setForm] = useState({ nameKa: st.name.ka, nameEn: st.name.en, phone: st.phone, email: st.email, districtId: st.districtId, pickupHours: st.pickupHours, pickupAddress: st.pickupAddress, pickupContact: st.pickupContact, vacation: st.vacation, notifyEmail: st.notifyEmail, notifySms: st.notifySms });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof form, v: string | boolean) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };

  async function save(e: FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (form.pickupAddress.trim().length < 5) err.pickupAddress = tx("მიუთითეთ სრული მისამართი.", "Enter the full pickup address.");
    if (form.pickupContact.trim().length < 2) err.pickupContact = tx("მიუთითეთ საკონტაქტო პირი.", "Enter the pickup contact.");
    if (!form.nameKa.trim()) err.nameKa = tx("მიუთითეთ მაღაზიის სახელი ქართულად.", "Enter the shop name in Georgian.");
    if (!form.nameEn.trim()) err.nameEn = tx("მიუთითეთ სახელი ინგლისურად.", "Enter the shop name in English.");
    if (!isValidGeorgianMobile(form.phone)) err.phone = tx("ნომერი უნდა იყოს +995 5XX XX XX XX ფორმატში.", "Use a Georgian mobile number: +995 5XX XX XX XX.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) err.email = tx("შეამოწმეთ ელფოსტა.", "Check the email address.");
    if (!/^\d{1,2}:\d{2}\s*[–-]\s*\d{1,2}:\d{2}$/.test(form.pickupHours.trim())) err.pickupHours = tx("მაგალითად: 10:00–19:00", "For example: 10:00–19:00");
    setErrors(err);
    if (Object.keys(err).length) {
      document.getElementById(`f-${Object.keys(err)[0]}`)?.focus();
      return;
    }
    const saved = await update((s) => ({ ...s, shops: { ...s.shops, [seller.id]: {
      name: { ka: form.nameKa.trim(), en: form.nameEn.trim() }, phone: formatGeorgianPhone(form.phone), email: form.email.trim(),
      pickupAddress: form.pickupAddress.trim(), pickupContact: form.pickupContact.trim(), districtId: form.districtId, pickupHours: form.pickupHours.trim().replace(/\s*[–-]\s*/, "–"), vacation: form.vacation,
      notifyEmail: form.notifyEmail, notifySms: form.notifySms,
    } } }));
    if (!saved) return;
    showToast({ message: tx("პარამეტრები შენახულია", "Settings saved") });
  }

  const field = (k: "nameKa" | "nameEn" | "email" | "pickupHours" | "pickupAddress" | "pickupContact", label: string, extra: Record<string, string> = {}) => (
    <div className="grid gap-1.5">
      <label htmlFor={`f-${k}`} className="text-sm font-medium">{label}</label>
      <input id={`f-${k}`} value={form[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `e-${k}` : undefined} className={`${input} ${errors[k] ? "border-carmine" : ""}`} {...extra} />
      {errors[k] && <p id={`e-${k}`} className="text-sm text-carmine">{errors[k]}</p>}
    </div>
  );

  return (
    <>
      <PageHeader title={tx("მაღაზიის პარამეტრები", "Shop settings")} intro={tx("რას ხედავენ მყიდველები და საიდან იღებს კურიერი შეკვეთებს.", "What customers see, and where couriers pick up your orders.")} />
      <form onSubmit={save} noValidate className="grid max-w-2xl gap-6">
        <Panel title={tx("მაღაზია", "Shop")}>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("nameKa", tx("სახელი ქართულად", "Name in Georgian"), { lang: "ka", autoComplete: "organization" })}
            {field("nameEn", tx("სახელი ინგლისურად", "Name in English"), { lang: "en" })}
          </div>
        </Panel>
        <Panel title={tx("კონტაქტი", "Contact")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label htmlFor="f-phone" className="text-sm font-medium">{tx("მობილური", "Mobile")}</label>
              <input id="f-phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => set("phone", formatGeorgianPhone(e.target.value))} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "e-phone" : undefined} className={`${input} ${errors.phone ? "border-carmine" : ""}`} />
              {errors.phone && <p id="e-phone" className="text-sm text-carmine">{errors.phone}</p>}
            </div>
            {field("email", tx("ელფოსტა", "Email"), { type: "email", autoComplete: "email", inputMode: "email" })}
          </div>
        </Panel>
        <Panel title={tx("გაყიდვის შეტყობინებები", "Sale notifications")}>
          <p className="mb-3 text-sm text-ink-3">{tx("როცა რამე გაიყიდება, მაშინვე შეგატყობინებთ ზემოთ მითითებულ ნომერზე და ელფოსტაზე.", "When something sells, we tell you right away at the mobile number and email above.")}</p>
          <div className="grid gap-3">
            {([["notifySms", tx("SMS ყოველ გაყიდვაზე", "SMS for every sale"), form.phone], ["notifyEmail", tx("ელფოსტა ყოველ გაყიდვაზე", "Email for every sale"), form.email]] as const).map(([k, label, to]) => (
              <label key={k} className="flex min-h-11 cursor-pointer items-start gap-3">
                <input type="checkbox" checked={form[k]} onChange={(e) => set(k, e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-azul" />
                <span className="min-w-0"><span className="block text-sm font-medium">{label}</span><span className="block break-words text-sm text-ink-3">{to}</span></span>
              </label>
            ))}
          </div>
          <p className="mt-3 text-xs text-ochre-700">{tx("დემო: შეტყობინებები დაფაზე ჩანს (ზარის ხატულა), მაგრამ რეალურად არ იგზავნება.", "Demo: notifications show on the board (bell icon) but aren't actually sent.")}</p>
        </Panel>
        <Panel title={tx("კურიერის აყვანა", "Courier pickup")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label htmlFor="f-district" className="text-sm font-medium">{tx("უბანი", "District")}</label>
              <select id="f-district" value={form.districtId} onChange={(e) => set("districtId", e.target.value)} className={input}>
                {DISTRICTS.map((d) => <option key={d.id} value={d.id}>{d.name[lang]}</option>)}
              </select>
            </div>
            {field("pickupAddress", tx("სრული მისამართი", "Full pickup address"))}
            {field("pickupContact", tx("საკონტაქტო პირი", "Pickup contact"))}
            {field("pickupHours", tx("აყვანის საათები", "Pickup hours"), { inputMode: "numeric" })}
          </div>
          <label className="mt-5 flex cursor-pointer items-start gap-3">
            <input type="checkbox" checked={form.vacation} onChange={(e) => set("vacation", e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-azul" />
            <span>
              <span className="block text-sm font-medium">{tx("შვებულების რეჟიმი", "Holiday mode")}</span>
              <span className="block text-sm text-ink-3">{tx("ახალი შეკვეთები შეჩერდება, სანამ არ დაბრუნდებით.", "Pause new orders until you're back.")}</span>
            </span>
          </label>
        </Panel>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className={btnPrimary}>{tx("შენახვა", "Save settings")}</button>
          <Link href="/store" className={btnSecondary}>{tx("გაუქმება", "Cancel")}</Link>
        </div>
      </form>
      <div className="mt-10 max-w-2xl border-t border-line pt-6">
        <button type="button" onClick={() => update((s) => ({ ...s, session: null }))} className={btnSecondary}>{tx("დაფიდან გასვლა", "Sign out of the board")}</button>
      </div>
    </>
  );
}
