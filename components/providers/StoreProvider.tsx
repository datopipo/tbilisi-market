"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useVisiblePolling } from "@/components/hooks/useVisiblePolling";
import { shippingOptions, type Service } from "@/lib/shipping";
import { sellerIdFor } from "@/lib/marketplace";
import { DEFAULT_DISTRICT_ID, deliveryFee, getDistrict } from "@/lib/delivery";
import { DEFAULT_LANG, DICTIONARIES, type Dict } from "@/lib/i18n";
import { applyCatalog, getProduct, unitPrice, type CatalogPatch } from "@/lib/products";
import { newOrderId, type Address, type Order, type Profile } from "@/lib/orders";
import { PROMOS, checkPromo, promoDiscount, type Promo } from "@/lib/promo";
import type { CartItem, District, Lang } from "@/lib/types";

const KEYS = {
  lang: "tm:lang",
  district: "tm:district",
  cart: "tm:cart",
  wishlist: "tm:wishlist",
  recent: "tm:recent",
  profile: "tm:profile",
  addresses: "tm:addresses",
  orders: "tm:orders",
  promo: "tm:promo",
} as const;

const MAX_RECENT = 12;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or unavailable — keep working in memory */
  }
}

export function cartKey(productId: string, variant?: Record<string, string>) {
  if (!variant) return productId;
  const v = Object.keys(variant)
    .sort()
    .map((k) => `${k}:${variant[k]}`)
    .join("|");
  return `${productId}#${v}`;
}

export type Toast = { id: number; message: string; actionLabel?: string; onAction?: () => void };

type StoreValue = {
  hydrated: boolean;
  sharedCommerce: boolean;
  commerceReady: boolean;
  /** Bumps when live catalog data (prices, stock) arrives, so product views re-render. */
  catalogVersion: number;
  lang: Lang;
  t: Dict;
  /** Inline copy helper: tx("ქართულად", "In English"). */
  tx: (ka: string, en: string) => string;
  setLang: (l: Lang) => void;

  district: District;
  setDistrictId: (id: string) => void;

  cart: CartItem[];
  cartCount: number;
  subtotal: number;
  service: Service; setService: (s: Service) => void; quotes: ReturnType<typeof shippingOptions>;
  shipping: number;
  /** Returns how many were added: fewer than asked (or 0) when the cart already holds the available stock. */
  addToCart: (productId: string, variant?: Record<string, string>, quantity?: number) => number;
  clearCart: () => void;
  promo?: Promo;
  /** A saved code that does not apply right now (cart below its minimum). It is not sent at checkout. */
  promoBlocked?: Promo;
  discount: number;
  total: number;
  setPromoCode: (code: string | null) => void;

  profile: Profile;
  setProfile: (p: Profile) => void;
  addresses: Address[];
  saveAddress: (a: Omit<Address, "id"> & { id?: string }) => Address;
  removeAddress: (id: string) => void;
  orders: Order[];
  placeOrder: (o: Omit<Order, "id" | "createdAt" | "demo">) => Promise<Order>;
  setQuantity: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;

  wishlist: string[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => void;

  recent: string[];
  addRecent: (productId: string) => void;
  clearRecent: () => void;

  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  quickViewId: string | null;
  openQuickView: (productId: string | null) => void;

  toasts: Toast[];
  showToast: (t: Omit<Toast, "id">) => void;
  dismissToast: (id: number) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [sharedCommerce, setSharedCommerce] = useState(false);
  const [commerceReady, setCommerceReady] = useState(false);
  const [commerceError, setCommerceError] = useState("");
  const pendingCheckout = useRef<{ payload: string; requestId: string } | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);
  const [districtId, setDistrictIdState] = useState(DEFAULT_DISTRICT_ID);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [quickViewId, setQuickViewId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [profile, setProfileState] = useState<Profile>({ name: "", phone: "", email: "" });
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [promoCode, setPromoCodeState] = useState<string | null>(null);
  const toastId = useRef(0);

  useEffect(() => {
    fetch("/api/commerce/session", { cache: "no-store" }).then(async response => {
      if (!response.ok) throw new Error("Checkout service is unavailable. Reload to retry.");
      const data = await response.json();
      setSharedCommerce(data.enabled === true);
      setCommerceReady(true);
    }).catch(e => setCommerceError(e.message));
  }, []);
  // Server orders: refreshed often only where the customer is watching them (account, order
  // and checkout pages), rarely elsewhere, and never in hidden tabs. Every tick is a storage read.
  const pathname = usePathname();
  const watchingOrders = /^\/(account|order|checkout)(\/|$)/.test(pathname ?? "");
  const refreshServerOrders = useCallback(async () => {
    try {
      const response = await fetch("/api/commerce/orders", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      setOrders(previous => [...data.orders.slice().reverse(), ...previous.filter(o => !o.serverStored)]);
    } catch { /* Keep last confirmed orders while disconnected. */ }
  }, []);
  useVisiblePolling(refreshServerOrders, watchingOrders ? 15_000 : 300_000, sharedCommerce);

  // Live catalog: admin price and stock edits, minus stock held by open orders.
  const [catalogVersion, setCatalogVersion] = useState(0);
  const refreshCatalog = useCallback(async (fresh = false) => {
    try {
      // `fresh` skips the 30-second CDN copy, after checkout reported changed prices or stock.
      const response = await fetch(fresh ? `/api/catalog?t=${Date.now()}` : "/api/catalog", fresh ? { cache: "no-store" } : undefined);
      if (!response.ok) return;
      const data = await response.json() as { products?: CatalogPatch[] };
      if (Array.isArray(data.products) && applyCatalog(data.products)) setCatalogVersion(v => v + 1);
    } catch { /* keep the built-in catalog */ }
  }, []);
  useVisiblePolling(() => refreshCatalog(), 300_000);
  useEffect(() => {
    const stale = () => { void refreshCatalog(true); };
    window.addEventListener("tm:catalog-stale", stale);
    return () => window.removeEventListener("tm:catalog-stale", stale);
  }, [refreshCatalog]);

  // Load persisted state once on the client.
  useEffect(() => {
    const storedLang = read<Lang>(KEYS.lang, DEFAULT_LANG);
    setLangState(storedLang === "en" ? "en" : "ka");
    setDistrictIdState(read(KEYS.district, DEFAULT_DISTRICT_ID));
    // Drop anything that no longer exists in the catalog.
    setCart(read<CartItem[]>(KEYS.cart, []).filter((i) => getProduct(i.productId) && i.quantity > 0));
    setWishlist(read<string[]>(KEYS.wishlist, []).filter((id) => getProduct(id)));
    setRecent(read<string[]>(KEYS.recent, []).filter((id) => getProduct(id)));
    setProfileState(read<Profile>(KEYS.profile, { name: "", phone: "", email: "" }));
    setAddresses(read<Address[]>(KEYS.addresses, []));
    setOrders(read<Order[]>(KEYS.orders, []));
    setPromoCodeState(read<string | null>(KEYS.promo, null));
    setHydrated(true);
  }, []);

  useEffect(() => { if (hydrated) write(KEYS.cart, cart); }, [cart, hydrated]);
  useEffect(() => { if (hydrated) write(KEYS.wishlist, wishlist); }, [wishlist, hydrated]);
  useEffect(() => { if (hydrated) write(KEYS.recent, recent); }, [recent, hydrated]);
  useEffect(() => { if (hydrated) write(KEYS.district, districtId); }, [districtId, hydrated]);
  useEffect(() => { if (hydrated) write(KEYS.profile, profile); }, [profile, hydrated]);
  useEffect(() => { if (hydrated) write(KEYS.addresses, addresses); }, [addresses, hydrated]);
  useEffect(() => { if (hydrated) write(KEYS.orders, orders.filter(o => !o.serverStored)); }, [orders, hydrated]);
  useEffect(() => { if (hydrated) write(KEYS.promo, promoCode); }, [promoCode, hydrated]);
  useEffect(() => {
    document.documentElement.lang = lang;
    if (hydrated) write(KEYS.lang, lang);
  }, [lang, hydrated]);

  const t = DICTIONARIES[lang];
  const district = getDistrict(districtId);

  const dismissToast = useCallback((id: number) => setToasts((ts) => ts.filter((x) => x.id !== id)), []);
  const showToast = useCallback(
    (toast: Omit<Toast, "id">) => {
      const id = ++toastId.current;
      setToasts((ts) => [...ts.slice(-2), { ...toast, id }]);
      window.setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast],
  );

  // Stock is per product: all variants of one product share it, as the server counts at checkout.
  const roomFor = (items: CartItem[], productId: string, exceptKey: string) =>
    Math.max(0, (getProduct(productId)?.stock ?? 0) - items.filter((i) => i.productId === productId && i.key !== exceptKey).reduce((n, i) => n + i.quantity, 0));

  const cartRef = useRef(cart);
  cartRef.current = cart;
  const addToCart = useCallback((productId: string, variant?: Record<string, string>, quantity = 1) => {
    const product = getProduct(productId);
    if (!product || product.stock <= 0) return 0;
    const key = cartKey(productId, variant);
    const added = Math.max(0, Math.min(quantity, roomFor(cartRef.current, productId, key) - (cartRef.current.find((i) => i.key === key)?.quantity ?? 0)));
    if (added > 0) setCart((items) => {
      const existing = items.find((i) => i.key === key);
      const room = roomFor(items, productId, key);
      if (room <= 0) return items;
      if (existing) return items.map((i) => (i.key === key ? { ...i, quantity: Math.min(room, i.quantity + quantity) } : i));
      return [...items, { key, productId, variant, quantity: Math.min(room, quantity) }];
    });
    return added;
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setCart((items) =>
      items
        .map((i) => (i.key === key ? { ...i, quantity: Math.max(0, Math.min(roomFor(items, i.productId, key), quantity)) } : i))
        .filter((i) => i.quantity > 0),
    );
  }, []);

  // Keep the cart within available stock when it loads and whenever live stock changes.
  useEffect(() => {
    if (!hydrated) return;
    const left = new Map<string, number>();
    const next: CartItem[] = [];
    for (const i of cart) {
      const available = left.get(i.productId) ?? getProduct(i.productId)?.stock ?? 0;
      const quantity = Math.min(i.quantity, available);
      left.set(i.productId, available - quantity);
      if (quantity > 0) next.push(quantity === i.quantity ? i : { ...i, quantity });
    }
    if (next.length === cart.length && next.every((i, n) => i === cart[n])) return;
    setCart(next);
    if (next.length < cart.length) showToast({ message: lang === "ka" ? "ზოგი პროდუქტი აღარ არის მარაგში და კალათიდან ამოიშალა." : "Some items sold out and were removed from your cart." });
    else showToast({ message: lang === "ka" ? "მარაგი შეიცვალა: კალათაში რაოდენობა შემცირდა." : "Stock changed: quantities in your cart were reduced." });
  // Runs on load and on live-catalog updates only; cart edits are already capped by addToCart/setQuantity.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, catalogVersion]);

  const removeFromCart = useCallback(
    (key: string) => {
      let removed: CartItem | undefined;
      let index = -1;
      setCart((items) => {
        index = items.findIndex((i) => i.key === key);
        removed = items[index];
        return items.filter((i) => i.key !== key);
      });
      showToast({
        message: DICTIONARIES[lang].removed,
        actionLabel: DICTIONARIES[lang].undo,
        onAction: () => {
          if (!removed) return;
          const item = removed;
          setCart((items) => {
            if (items.some((i) => i.key === item.key)) return items;
            const next = [...items];
            next.splice(Math.max(0, index), 0, item);
            return next;
          });
        },
      });
    },
    [lang, showToast],
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      const has = wishlist.includes(productId);
      setWishlist((ids) => (has ? ids.filter((id) => id !== productId) : [productId, ...ids.filter((id) => id !== productId)]));
      showToast({ message: has ? DICTIONARIES[lang].removedFromWishlist : DICTIONARIES[lang].addedToWishlist });
    },
    [lang, showToast, wishlist],
  );

  const addRecent = useCallback((productId: string) => {
    setRecent((ids) => [productId, ...ids.filter((id) => id !== productId)].slice(0, MAX_RECENT));
  }, []);

  const openQuickView = useCallback(
    (productId: string | null) => {
      setQuickViewId(productId);
      if (productId) addRecent(productId);
    },
    [addRecent],
  );

  const subtotal = useMemo(
    () =>
      cart.reduce((sum, i) => {
        const p = getProduct(i.productId);
        return p ? sum + unitPrice(p, i.variant) * i.quantity : sum;
      }, 0),
    // catalogVersion: live prices are applied to the shared product list in place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cart, catalogVersion],
  );

  // Only a code that is valid for the current subtotal is applied and sent to the server, which
  // rejects codes below their minimum. A saved code comes back on its own once the cart qualifies.
  const savedPromo = PROMOS.find((p) => p.code === promoCode);
  const promoCheck = savedPromo ? checkPromo(savedPromo.code, subtotal) : undefined;
  const promo = promoCheck?.ok ? promoCheck.promo : undefined;
  const promoBlocked = savedPromo && !promo ? savedPromo : undefined;
  const discount = promoDiscount(promo, subtotal);
  const [selectedService,setService] = useState<Service>("standard");
  const quotes = shippingOptions(cart.flatMap(i=>{ const p=getProduct(i.productId); return p?[{...i,sellerId:sellerIdFor(p)}]:[]; }),district,promo?.kind==="freeDelivery");
  const service = selectedService==="express" && quotes.express!==null ? "express" : "standard";
  const shipping = quotes[service] ?? quotes.standard;

  const saveAddress = useCallback((a: Omit<Address, "id"> & { id?: string }) => {
    const saved: Address = { ...a, id: a.id ?? `addr-${Date.now().toString(36)}` };
    setAddresses((list) => {
      let next = list.some((x) => x.id === saved.id) ? list.map((x) => (x.id === saved.id ? saved : x)) : [...list, saved];
      if (saved.isDefault || next.length === 1) next = next.map((x) => ({ ...x, isDefault: x.id === saved.id }));
      return next;
    });
    return saved;
  }, []);

  const removeAddress = useCallback((id: string) => {
    setAddresses((list) => {
      const next = list.filter((x) => x.id !== id);
      if (next.length && !next.some((x) => x.isDefault)) next[0] = { ...next[0], isDefault: true };
      return next;
    });
  }, []);

  const placeOrder = useCallback(
    async (o: Omit<Order, "id" | "createdAt" | "demo">) => {
      if (!commerceReady || commerceError) throw new Error(commerceError || "Checkout is still loading. Please try again.");
      let order: Order;
      if (sharedCommerce) {
        const payload = JSON.stringify(o);
        if (!pendingCheckout.current) {
          try { pendingCheckout.current = JSON.parse(sessionStorage.getItem("tm:checkout-request") ?? "null"); } catch { /* ignore */ }
        }
        if (pendingCheckout.current?.payload !== payload) pendingCheckout.current = { payload, requestId: crypto.randomUUID() };
        try { sessionStorage.setItem("tm:checkout-request", JSON.stringify(pendingCheckout.current)); } catch { /* memory retains retry identity */ }
        const response = await fetch("/api/commerce/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: o, requestId: pendingCheckout.current.requestId }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Order could not be saved.");
        order = data.order;
        pendingCheckout.current = null;
        try { sessionStorage.removeItem("tm:checkout-request"); } catch { /* ignore */ }
      } else order = { ...o, id: newOrderId(orders.map((x) => x.id)), createdAt: Date.now(), demo: true };
      setOrders((list) => [order, ...list.filter(o => o.id !== order.id)]);
      setCart([]);
      setPromoCodeState(null);
      return order;
    },
    [orders, sharedCommerce, commerceReady, commerceError],
  );

  const value: StoreValue = {
    hydrated, sharedCommerce, commerceReady, catalogVersion,
    lang,
    t,
    tx: (ka, en) => (lang === "ka" ? ka : en),
    setLang: setLangState,
    district,
    setDistrictId: setDistrictIdState,
    cart,
    cartCount: cart.reduce((n, i) => n + i.quantity, 0),
    subtotal,
    shipping, service, setService, quotes,
    addToCart,
    clearCart: () => setCart([]),
    promo,
    promoBlocked,
    discount,
    total: Math.max(0, subtotal - discount) + shipping,
    setPromoCode: setPromoCodeState,
    profile,
    setProfile: setProfileState,
    addresses,
    saveAddress,
    removeAddress,
    orders,
    placeOrder,
    setQuantity,
    removeFromCart,
    wishlist,
    isWishlisted: (id) => wishlist.includes(id),
    toggleWishlist,
    recent,
    addRecent,
    clearRecent: () => setRecent([]),
    cartOpen,
    setCartOpen,
    quickViewId,
    openQuickView,
    toasts,
    showToast,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

/**
 * Renders children in Georgian whatever language the storefront is set to.
 * Used by the back-office boards (/admin, /store), which are Georgian only.
 */
export function GeorgianOnly({ children }: { children: ReactNode }) {
  const ctx = useStore();
  const value = useMemo<StoreValue>(() => ({ ...ctx, lang: "ka", t: DICTIONARIES.ka, tx: (ka: string) => ka }), [ctx]);
  return <StoreContext.Provider value={value}><div lang="ka">{children}</div></StoreContext.Provider>;
}
