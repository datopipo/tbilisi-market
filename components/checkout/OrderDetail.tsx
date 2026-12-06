"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductImage } from "@/components/product/ProductImage";
import { CheckIcon, ClockIcon, PinIcon, WalletIcon } from "@/components/ui/icons";
import { DISTRICTS } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { type Order } from "@/lib/orders";

import { useMarket } from "@/components/market/useMarket";
import { STATUS_LABEL, getSeller } from "@/lib/marketplace";

export function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function StatusPill({ order, now }: { order: Order; now: number }) {
  const { lang } = useStore();
  const market = useMarket();
  const parts = market.orders.filter((o) => o.parentOrderId === order.id);
  const statuses = [...new Set(parts.map((o) => o.status))];
  const status = statuses.length === 1 ? statuses[0] : null;
  const label = status ? STATUS_LABEL[status][lang] : statuses.length ? (lang === "ka" ? "განსხვავებული სტატუსები" : "Mixed item statuses") : STATUS_LABEL.new[lang];
  const done = status === "delivered";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${done ? "bg-mint-50 text-leaf" : "bg-sky-50 text-azul"}`}>
      {done ? <CheckIcon size={13} /> : <ClockIcon size={13} />} {label}
    </span>
  );
}

/** Order confirmation (fresh orders) and tracking page. */
export function OrderDetail({ id, inAccount }: { id: string; inAccount?: boolean }) {
  const { orders, hydrated, lang, t, tx, sharedCommerce } = useStore();
  const now = useNow();
  const market = useMarket();
  const order = orders.find((o) => o.id === id);

  if (!hydrated || (sharedCommerce && !market.hydrated)) return <div className="mx-auto max-w-4xl px-4 py-10"><div className="skeleton h-80 rounded-[28px]" aria-hidden="true" /></div>;
  if (!order)
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold">{tx("შეკვეთა ვერ მოიძებნა", "Order not found")}</h1>
        <p className="mt-2 text-ink-3">{tx(`შეკვეთა ${id} ამ მოწყობილობაზე არ არის შენახული. სადემო შეკვეთები ინახება მხოლოდ იმ ბრაუზერში, სადაც გაფორმდა.`, `Order ${id} isn't saved on this device. Check that you are using the browser session that placed this order.`)}</p>
        <Link href="/account/orders" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-buy px-6 font-semibold text-night hover:bg-buy-600">{tx("ჩემი შეკვეთები", "My orders")}</Link>
      </div>
    );

  const shipments = market.orders.filter((o) => o.parentOrderId === order.id);
  const groups=new Map<string,typeof shipments>();
  for(const row of shipments){
    const key=row.bookingGroup??"pending-"+row.sellerId;
    groups.set(key,[...(groups.get(key)??[]),row]);
  }
  const booked=[...groups.values()].filter(rows=>rows[0].bookingGroup).length;
  const stageText:Record<string,string>={
    booked:tx("კურიერი დაჯავშნილია","Courier booked"),retry:tx("მოსალოდნელია მეორე მცდელობა","Awaiting second attempt"),
    returning:tx("ბრუნდება გატანის წერტილში","Returning to pickup point"),review:tx("ინციდენტი განიხილება","Delivery under review"),
    returned:tx("დაბრუნებულია","Returned"),delivered:tx("ჩაბარებულია","Delivered")
  };
  const fresh = !inAccount && now - order.createdAt < 10 * 60_000;
  const district = DISTRICTS.find((d) => d.id === order.address.districtId);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-5 sm:px-6 sm:pt-8">
      <Breadcrumbs items={[{ label: t.account, href: "/account/orders" }, { label: tx("შეკვეთები", "Orders"), href: "/account/orders" }, { label: order.id }]} />

      {fresh && (
        <div className="mt-4 flex items-start gap-4 rounded-[28px] bg-mint p-5 sm:p-6">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-leaf"><CheckIcon size={24} /></span>
          <div>
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{tx("მადლობა! შეკვეთა მიღებულია", "Thank you! Your order is placed")}</h1>
            <p className="mt-1 text-ink-2">
              {tx(`შეკვეთის ნომერი ${order.id}. კურიერი დაგირეკავს ${order.contact.phone}-ზე მიტანამდე.`, `Order number ${order.id}. The courier will call ${order.contact.phone} before arriving.`)}
            </p>
            <p className="mt-2 inline-flex rounded-full bg-white/70 px-2.5 py-1 text-xs font-semibold text-ochre-700">{tx("სადემო შეკვეთა — რეალური მიტანა არ მოხდება", "Demo order: nothing will actually be delivered")}</p>
          </div>
        </div>
      )}

      {!fresh && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[26px] font-bold sm:text-4xl">{tx("შეკვეთა", "Order")} {order.id}</h1>
          <StatusPill order={order} now={now} />
        </div>
      )}

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="track-title" className="rounded-[28px] border border-line bg-card p-5 sm:p-6">
            <h2 id="track-title" className="font-display text-xl font-bold">{tx("შეკვეთის სტატუსი", "Order status")}</h2>
            <p className="mt-1 text-sm text-ink-3">{tx("დაჯავშნილი გზავნილები","Booked deliveries")}: {booked}</p>
            <ul className="mt-5 space-y-4">{[...groups.entries()].map(([key,rows])=>{
              const confirmed=Boolean(rows[0].bookingGroup);
              return <li key={key} className="rounded-xl border border-line p-4">
                <h3 className="font-semibold">{confirmed?tx("გზავნილი","Shipment"):tx("დაჯავშნამდე","Before booking")} · {getSeller(rows[0].sellerId)?.name[lang]}</h3>
                {rows.map(row=><div key={row.id} className="mt-2 text-sm">
                  {row.lines.map((l,i)=><p key={i}>{l.qty} × {l.name[lang]} {Object.values(l.variant??{}).join(" · ")}</p>)}
                  <p className="text-ink-3">{(row.progress && stageText[row.progress.stage]) || STATUS_LABEL[row.status][lang]}</p>
                  {row.progress?.refundDue!==undefined && <p>{tx("დასაბრუნებელი თანხა","Refund due")}: {formatPrice(row.progress.refundDue,lang)}</p>}
                </div>)}
                {rows[0].trackingUrl && <a href={rows[0].trackingUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-semibold text-azul hover:border-azul">{tx("კურიერის თვალყურის დევნება", "Track the courier")}</a>}
                {confirmed && <p className="mt-3 border-t border-line pt-2 font-semibold">{tx("კურიერთან დარჩენილი გადასახდელი","Remaining due to this courier")}: {formatPrice(rows.reduce((n,r)=>n+Math.round((r.courierDue??0)*100),0)/100,lang)}</p>}
              </li>;
            })}</ul>
            <p className="mt-3 text-xs text-ink-3">{order.serverStored ? tx("საცდელი შეკვეთა სერვერზე ინახება. რეალური გადახდა და მიტანა გამორთულია.", "Sandbox order saved on the server. Real payment and delivery are disabled.") : tx("დემო: შეკვეთა და სტატუსები მხოლოდ ამ ბრაუზერში ინახება.", "Demo: orders and statuses are stored only in this browser.")}</p>
            {market.syncError && <p role="alert" className="mt-2 text-sm text-carmine">{market.syncError}</p>}
          </section>

          <section aria-labelledby="items-title" className="rounded-[28px] border border-line bg-card p-5 sm:p-6">
            <h2 id="items-title" className="font-display text-xl font-bold">{tx("პროდუქტები", "Items")}</h2>
            <ul className="mt-4 divide-y divide-line">
              {order.items.map((i) => (
                <li key={i.key} className="flex items-center gap-3 py-3 text-sm">
                  <ProductImage src={i.image} alt="" fallbackLabel=" " sizes="56px" className="h-14 w-14 shrink-0 rounded-xl" />
                  <span className="min-w-0 flex-1">{i.name[lang]} <span className="text-ink-3">× {i.quantity}</span></span>
                  <span className="font-semibold">{formatPrice(i.unitPrice * i.quantity, lang)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="min-w-0 space-y-4">
          <div className="space-y-4 rounded-[28px] border border-line bg-card p-5 text-sm sm:p-6">
            <div>
              <h2 className="flex items-center gap-2 font-semibold"><PinIcon size={16} /> {tx("მიტანა", "Delivery")}</h2>
              <p className="mt-1 text-ink-2">
                {order.contact.name}<br />
                {district?.name[lang]}, {order.address.street} {order.address.building}
                {order.address.apartment ? `, ${tx("ბ.", "apt.")} ${order.address.apartment}` : ""}
                {order.address.floor ? `, ${tx("სართ.", "fl.")} ${order.address.floor}` : ""}
                <br />
                {order.service ? (order.service==="express"?tx("ექსპრესი · იმავე დღეს","Express · same day"):tx("სტანდარტული · 3 დღეში","Standard · within 3 days")) : order.window.day === "today" ? tx("დღეს", "Today") : tx("ხვალ", "Tomorrow")} {order.window.slot}
              </p>
              {order.address.instructions && <p className="mt-1 text-ink-3">„{order.address.instructions}“</p>}
            </div>
            <div>
              <h2 className="flex items-center gap-2 font-semibold"><WalletIcon size={16} /> {tx("გადახდა", "Payment")}</h2>
              <p className="mt-1 text-ink-2">{order.payment === "card" ? tx("ბარათი (სადემო, გადახდილია)", "Card (demo, paid)") : tx("ნაღდი ფული მიტანისას", "Cash on delivery")}</p>
            </div>
            {order.prepaid!==undefined && <p>{tx("წინასწარი გადახდა","Prepayment")}: {formatPrice(order.prepaid,lang)} · {tx("კურიერთან","Due to courier")}: {formatPrice(order.cashDue??0,lang)}</p>}
            <dl className="space-y-2 border-t border-line pt-4">
              <div className="flex justify-between"><dt className="text-ink-2">{t.subtotal}</dt><dd>{formatPrice(order.subtotal, lang)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between text-leaf"><dt>{tx("ფასდაკლება", "Discount")} {order.promoCode && `(${order.promoCode})`}</dt><dd>−{formatPrice(order.discount, lang)}</dd></div>}
              <div className="flex justify-between"><dt className="text-ink-2">{t.delivery}</dt><dd>{order.delivery === 0 ? t.free : formatPrice(order.delivery, lang)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>{t.total}</dt><dd>{formatPrice(order.total, lang)}</dd></div>
            </dl>
          </div>
          <Link href="/" className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-buy px-6 font-semibold text-night hover:bg-buy-600">{t.continueShopping}</Link>
          <Link href="/account/orders" className="inline-flex min-h-11 w-full items-center justify-center text-sm font-semibold text-azul hover:underline">{tx("ყველა შეკვეთა", "All orders")}</Link>
        </aside>
      </div>
    </div>
  );
}
