"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useVisiblePolling } from "@/components/hooks/useVisiblePolling";
import { useStore } from "@/components/providers/StoreProvider";
import {
  SELLERS, browserOrders, demoOrders, sellerIdFor,
  type MarketOrder, type OrderStatus, type Seller, type SellerStatus,
} from "@/lib/marketplace";
import { PRODUCTS } from "@/lib/products";
import type { PreparedShipment } from "@/lib/fulfillment/shipment";
import type { Order } from "@/lib/orders";
import type { Localized, Product } from "@/lib/types";

/**
 * Shared demo state for the admin and seller boards, kept in this browser's
 * localStorage. Approving a shop in /admin lets it sign in at /store; moving an
 * order on /store shows up in /admin. Nothing is sent to a server.
 */

export type ProductEdit = { price?: number; stock?: number; hidden?: boolean };

export type DraftProduct = {
  id: string;
  sellerId: string;
  name: Localized;
  brand: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  createdAt: number;
  review: "pending" | "approved" | "rejected";
};

export type ShopSettings = { pickupAddress: string; pickupContact: string; name: Localized; phone: string; email: string; districtId: string; pickupHours: string; vacation: boolean; notifyEmail: boolean; notifySms: boolean };

export type MarketState = {
  shipments: Record<string, PreparedShipment>;
  sellerStatus: Record<string, SellerStatus>;
  orderStatus: Record<string, OrderStatus>;
  productEdits: Record<string, ProductEdit>;
  drafts: DraftProduct[];
  shops: Record<string, Partial<ShopSettings>>;
  /** Shop signed in on /store in this browser. */
  session: string | null;
  /** Per shop: when its sale notifications were last opened. */
  seenAt: Record<string, number>;
};

const KEY = "tm:market";
const EMPTY: MarketState = { shipments: {}, sellerStatus: {}, orderStatus: {}, productEdits: {}, drafts: [], shops: {}, session: null, seenAt: {} };

function read(): MarketState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export type MarketSeller = Seller & { settings: ShopSettings };

type RemoteSnapshot = { sellerId: string | null; parts: MarketOrder[] };
let remote: { at: number; promise: Promise<RemoteSnapshot> } | null = null;
/**
 * Session and order snapshot shared by every useMarket() on the page (each order's status
 * pill calls the hook), so one refresh costs two requests, not two per component.
 * Reused for 5 s; `force` fetches fresh data after a change.
 */
function loadRemote(force: boolean): Promise<RemoteSnapshot> {
  if (!force && remote && Date.now() - remote.at < 5000) return remote.promise;
  const promise = (async () => {
    const sessionResponse = await fetch("/api/commerce/session", { cache: "no-store" });
    if (!sessionResponse.ok) throw new Error("Could not verify shop session.");
    const session = await sessionResponse.json();
    const customerResponse = await fetch("/api/commerce/orders", { cache: "no-store" });
    if (!customerResponse.ok) throw new Error("Could not load customer orders.");
    const customer = await customerResponse.json();
    return { sellerId: session.sellerId ?? null, parts: Array.isArray(customer.parts) ? customer.parts as MarketOrder[] : [] };
  })();
  const entry = { at: Date.now(), promise };
  remote = entry;
  promise.catch(() => { if (remote === entry) remote = null; });
  return promise;
}

export function useMarket() {
  const { orders: placed, sharedCommerce, showToast } = useStore();
  const [remoteOrders, setRemoteOrders] = useState<MarketOrder[]>([]);
  const [remoteReady, setRemoteReady] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [state, setState] = useState<MarketState>(EMPTY);
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState(0);
  // Orders placed in another tab's storefront arrive through the storage event.
  const [livePlaced, setLivePlaced] = useState<Order[] | null>(null);

  useEffect(() => {
    setState(read());
    try { setLivePlaced(JSON.parse(localStorage.getItem("tm:orders") ?? "[]") as Order[]); } catch { /* ignore */ }
    setNow(Date.now());
    setHydrated(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && !sharedCommerce) setState(read());
      if (e.key === "tm:orders") {
        try { setLivePlaced(JSON.parse(e.newValue ?? "[]") as Order[]); setNow(Date.now()); } catch { /* ignore malformed */ }
      }
    };
    const tick = window.setInterval(() => setNow(Date.now()), 60_000);
    const onLocal = () => { if (!sharedCommerce) setState(read()); };
    window.addEventListener("tm:market-changed", onLocal);
    window.addEventListener("storage", onStorage);
    return () => { window.removeEventListener("tm:market-changed", onLocal); window.removeEventListener("storage", onStorage); window.clearInterval(tick); };
  }, [sharedCommerce]);

  const refresh = useCallback(async (force = false) => {
    if (!sharedCommerce) return;
    const { sellerId, parts } = await loadRemote(force);
    const orders = [...new Map<string, MarketOrder>(parts.map((o) => [o.id, o])).values()];
    const session = { sellerId };
    setRemoteOrders(orders);
    setState({ ...EMPTY, session: session.sellerId, shops: {}, shipments: {}, orderStatus: Object.fromEntries(orders.map(o => [o.id, o.status])) });
    setNow(Date.now()); setRemoteReady(true); setSyncError("");
  }, [sharedCommerce]);

  const sync = useCallback(() => refresh().catch(e => setSyncError(e instanceof Error ? e.message : "Sync failed.")), [refresh]);
  useVisiblePolling(sync, 15000, sharedCommerce);
  useEffect(() => {
    if (!sharedCommerce) return;
    const onChanged = () => { void refresh().catch(e => setSyncError(e instanceof Error ? e.message : "Sync failed.")); };
    window.addEventListener("tm:server-changed", onChanged);
    return () => window.removeEventListener("tm:server-changed", onChanged);
  }, [sharedCommerce, refresh]);

  const login = async (sellerId: string, password: string) => {
    const response = await fetch("/api/commerce/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sellerId, password }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Sign-in failed.");
    await refresh(true);
  };

  const update = useCallback(async (fn: (s: MarketState) => MarketState): Promise<boolean> => {
    if (!sharedCommerce) {
      const next = fn(read());
      try { localStorage.setItem(KEY, JSON.stringify(next)); queueMicrotask(() => window.dispatchEvent(new Event("tm:market-changed"))); } catch { /* keep memory state */ }
      setState(next); return true;
    }
    const next = fn(state);
    if (next === state) return false;
    try {
      if (state.session && next.session === null) {
        const response = await fetch("/api/commerce/session", { method: "DELETE" });
        if (!response.ok) throw new Error("Sign-out failed.");
      } else {
        const sid = state.session;
        if (!sid) throw new Error("Sign in to your shop first.");
        let body: unknown;
        if (next.shops[sid] !== state.shops[sid]) body = { action: "settings", settings: next.shops[sid] };
        else {
          const shipmentId = Object.keys(next.shipments).find(id => next.shipments[id] !== state.shipments[id]);
          const orderId = shipmentId ?? Object.keys(next.orderStatus).find(id => next.orderStatus[id] !== state.orderStatus[id]);
          if (!orderId) throw new Error("This feature is not connected to shared storage yet.");
          const action = shipmentId ? "prepare" : next.orderStatus[orderId] === "confirmed" ? "confirm" : next.orderStatus[orderId] === "cancelled" ? "cancel" : "unsupported";
          body = { action, orderId, expectedStatus: state.orderStatus[orderId] ?? "new", parcel: shipmentId ? next.shipments[shipmentId].parcel : undefined };
        }
        const response = await fetch("/api/commerce/seller", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Update failed.");
      }
      await refresh(true);
      window.dispatchEvent(new Event("tm:server-changed"));
      return true;
    } catch (e) { showToast({ message: e instanceof Error ? e.message : "Update failed." }); void refresh(true).catch(() => {}); return false; }
  }, [sharedCommerce, state, refresh, showToast]);

  const sellers: MarketSeller[] = useMemo(() => SELLERS.map((s) => {
    const o = state.shops[s.id] ?? {};
    return {
      ...s,
      status: state.sellerStatus[s.id] ?? s.status,
      settings: {
        pickupAddress: o.pickupAddress ?? "", pickupContact: o.pickupContact ?? s.owner,
        name: o.name ?? s.name, phone: o.phone ?? s.phone, email: o.email ?? s.email,
        districtId: o.districtId ?? s.districtId, pickupHours: o.pickupHours ?? "10:00–19:00", vacation: o.vacation ?? false,
        notifyEmail: o.notifyEmail ?? true, notifySms: o.notifySms ?? true,
      },
    };
  }), [state.sellerStatus, state.shops]);

  const orders: MarketOrder[] = useMemo(() => {
    if (sharedCommerce) return [...remoteOrders, ...browserOrders(placed.filter(o => !o.serverStored), now)].sort((a,b) => b.createdAt - a.createdAt);
    if (!now) return [];
    const byId = new Map([...(livePlaced ?? []), ...placed].map((o) => [o.id, o]));
    return [...browserOrders([...byId.values()], now), ...demoOrders(now)]
      .map((o) => (state.orderStatus[o.id] ? { ...o, status: state.orderStatus[o.id] } : o))
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [now, placed, livePlaced, state.orderStatus, sharedCommerce, remoteOrders]);

  const products: Product[] = useMemo(() => PRODUCTS.map((p) => {
    const e = state.productEdits[p.id];
    return e ? { ...p, price: e.price ?? p.price, stock: e.stock ?? p.stock } : p;
  }), [state.productEdits]);

  return { state, update, hydrated: hydrated && (!sharedCommerce || remoteReady), sharedCommerce, syncError, login, now, sellers, orders, products, sellerIdFor };
}

export function newDraftId() {
  return `d-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4)}`;
}
