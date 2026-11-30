"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { Overlay } from "@/components/ui/Overlay";
import { CheckIcon, CloseIcon, PhoneIcon } from "@/components/ui/icons";
import { formatPrice } from "@/lib/format";
import type { MarketOrder } from "@/lib/marketplace";
import { saleMessage } from "@/lib/notifications";
import type { useMarket, MarketSeller } from "@/components/market/useMarket";
import { timeAgo } from "./ui";

type Market = ReturnType<typeof useMarket>;
const WEEK = 7 * 86_400_000;

export const BellIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9.5a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5Z" /><path d="M10 19.5a2 2 0 0 0 4 0" />
  </svg>
);
const MailIcon = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" />
  </svg>
);

/** Sales that triggered a notification: everything the shop sold in the last 7 days. */
export function useSaleNotifications(market: Market, seller: MarketSeller) {
  const sales = market.orders.filter((o) => o.sellerId === seller.id && o.createdAt >= market.now - WEEK && o.status !== "cancelled");
  const seen = market.state.seenAt[seller.id] ?? 0;
  const unread = sales.filter((o) => o.createdAt > seen).length;
  const markSeen = () => market.update((s) => ({ ...s, seenAt: { ...s.seenAt, [seller.id]: Date.now() } }));
  return { sales, unread, markSeen, seen };
}

/** Toast when a new order for this shop arrives while the board is open. */
export function useLiveSaleAlerts(market: Market, seller: MarketSeller) {
  const { showToast, tx, lang } = useStore();
  const known = useRef<Set<string> | null>(null);
  const mountedAt = useRef(Date.now());
  useEffect(() => {
    const mine = market.orders.filter((o) => o.sellerId === seller.id);
    if (!market.now) return;
    if (!known.current) { known.current = new Set(mine.map((o) => o.id)); return; }
    for (const o of mine) {
      if (known.current.has(o.id)) continue;
      known.current.add(o.id);
      if (o.createdAt < mountedAt.current - 60_000) continue;
      const channels = [seller.settings.notifySms && "SMS", seller.settings.notifyEmail && tx("ელფოსტა", "email")].filter(Boolean).join(tx(" და ", " and "));
      showToast({ message: tx(`გაიყიდა: ${o.lines[0].name.ka} · ${formatPrice(o.itemsTotal, "ka")}${channels ? `. ${channels} გაიგზავნა (დემო)` : ""}`,
        `Sold: ${o.lines[0].name.en} · ${formatPrice(o.itemsTotal, lang)}${channels ? `. ${channels} sent (demo)` : ""}`) });
    }
  }, [market.orders, market.now, seller, showToast, tx, lang]);
}

export function NotificationsButton({ market, seller, className = "" }: { market: Market; seller: MarketSeller; className?: string }) {
  const { tx } = useStore();
  const [open, setOpen] = useState(false);
  const { unread } = useSaleNotifications(market, seller);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={unread ? tx(`შეტყობინებები, ${unread} ახალი`, `Notifications, ${unread} new`) : tx("შეტყობინებები", "Notifications")}
        className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-paper-2 ${className}`}>
        <BellIcon />
        {unread > 0 && <span className="absolute right-1 top-1 min-w-[18px] rounded-full bg-carmine px-1 text-center text-[11px] font-semibold leading-[18px] text-white" aria-hidden="true">{unread > 9 ? "9+" : unread}</span>}
      </button>
      <NotificationsPanel open={open} onClose={() => setOpen(false)} market={market} seller={seller} />
    </>
  );
}

function NotificationsPanel({ open, onClose, market, seller }: { open: boolean; onClose: () => void; market: Market; seller: MarketSeller }) {
  const { tx, lang } = useStore();
  const { sales, markSeen, seen } = useSaleNotifications(market, seller);
  const [seenWhenOpened, setSeenWhenOpened] = useState(seen);
  useEffect(() => {
    if (open) { setSeenWhenOpened(seen); markSeen(); }
    // Only when the panel opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const { notifyEmail, notifySms, email, phone } = seller.settings;

  return (
    <Overlay open={open} onClose={onClose} labelledBy="notif-title" variant="drawer-right">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 id="notif-title" className="text-lg font-semibold">{tx("გაყიდვების შეტყობინებები", "Sale notifications")}</h2>
          <button type="button" onClick={onClose} aria-label={tx("დახურვა", "Close")} className="grid h-11 w-11 place-items-center rounded-full hover:bg-paper-2"><CloseIcon size={20} /></button>
        </div>
        <div className="border-b border-line bg-paper-2 px-5 py-3 text-sm text-ink-2">
          <p>{tx("ყოველ გაყიდვაზე გეგზავნებათ:", "For every sale we notify you by:")}</p>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            <span className={`inline-flex items-center gap-1.5 ${notifySms ? "" : "text-ink-3 line-through"}`}><PhoneIcon size={14} />SMS {phone}</span>
            <span className={`inline-flex items-center gap-1.5 ${notifyEmail ? "" : "text-ink-3 line-through"}`}><MailIcon />{email}</span>
          </p>
          <p className="mt-2 text-xs text-ochre-700">{tx("დემო: შეტყობინებები აქ ჩანს, მაგრამ რეალურად არ იგზავნება.", "Demo: notifications appear here but aren't actually sent.")}{" "}
            <Link href="/store/settings" onClick={onClose} className="font-medium text-azul underline">{tx("პარამეტრები", "Settings")}</Link></p>
        </div>
        <ul className="flex-1 divide-y divide-line overflow-y-auto">
          {sales.length ? sales.map((o) => <NotificationItem key={o.id} order={o} seller={seller} isNew={o.createdAt > seenWhenOpened} now={market.now} />)
            : <li className="px-5 py-10 text-center text-sm text-ink-3">{tx("ბოლო 7 დღეში გაყიდვა არ ყოფილა.", "No sales in the last 7 days.")}</li>}
        </ul>
        <div className="border-t border-line px-5 py-3">
          <Link href="/store/orders" onClick={onClose} className="inline-flex min-h-11 items-center text-sm font-semibold text-azul hover:underline">{tx("ყველა შეკვეთა", "All orders")}</Link>
        </div>
      </div>
    </Overlay>
  );
}

function NotificationItem({ order: o, seller, isNew, now }: { order: MarketOrder; seller: MarketSeller; isNew: boolean; now: number }) {
  const { tx, lang } = useStore();
  const msg = saleMessage(o, seller.settings.name.ka);
  const { notifyEmail, notifySms } = seller.settings;
  return (
    <li className={`px-5 py-4 ${isNew ? "bg-ochre-50/60" : ""}`}>
      <div className="flex items-start gap-3">
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isNew ? "bg-carmine" : "bg-transparent"}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{isNew && <span className="sr-only">{tx("ახალი: ", "New: ")}</span>}{tx("გაიყიდა", "Sold")}: {o.lines.map((l) => `${l.qty}× ${l.name[lang]}`).join(", ")}</p>
          <p className="text-sm text-ink-3">{formatPrice(o.itemsTotal, lang)} · {o.id} · {timeAgo(o.createdAt, now, lang)}</p>
          <p className="mt-2 flex flex-wrap gap-2 text-xs">
            {notifySms && <span className="inline-flex items-center gap-1 rounded-full bg-mint-50 px-2 py-0.5 text-leaf"><CheckIcon size={12} />SMS</span>}
            {notifyEmail && <span className="inline-flex items-center gap-1 rounded-full bg-mint-50 px-2 py-0.5 text-leaf"><CheckIcon size={12} />{tx("ელფოსტა", "Email")}</span>}
            {!notifySms && !notifyEmail && <span className="text-ink-3">{tx("შეტყობინებები გამორთულია", "Notifications off")}</span>}
          </p>
          {(notifySms || notifyEmail) && (
            <details className="group mt-2 text-sm">
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-azul">{tx("გაგზავნილი ტექსტის ნახვა", "See what was sent")}</summary>
              {notifySms && <div className="mt-1 rounded-xl bg-paper-2 p-3"><p className="text-xs font-semibold text-ink-3">SMS · {seller.settings.phone}</p><p lang="ka" className="mt-1 break-words">{msg.sms}</p></div>}
              {notifyEmail && <div className="mt-2 rounded-xl bg-paper-2 p-3"><p className="text-xs font-semibold text-ink-3">{tx("ელფოსტა", "Email")} · {seller.settings.email}</p><p lang="ka" className="mt-1 font-semibold">{msg.email.subject}</p><p lang="ka" className="mt-1 whitespace-pre-line break-words text-ink-2">{msg.email.body}</p></div>}
            </details>
          )}
        </div>
      </div>
    </li>
  );
}
