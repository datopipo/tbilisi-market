"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { NODES, getNode, topOf } from "@/lib/taxonomy";
import type { Lang, Product } from "@/lib/types";
import report from "@/data/import-report.json";
import s from "./admin.module.css";
import { useStore } from "@/components/providers/StoreProvider";
import { useMarket } from "@/components/market/useMarket";
import { useVisiblePolling } from "@/components/hooks/useVisiblePolling";
import type { MarketOrder } from "@/lib/marketplace";
import { formatPrice } from "@/lib/format";
import { LogoMark } from "@/components/ui/icons";
import { Wordmark } from "@/components/ui/Wordmark";
import { DemoNote, MarketOverview, OrdersView, PromosView, SellersView } from "./AdminMarket";
import { DispatchView } from "./DispatchView";

type Catalog = { document: { products: Product[]; updatedAt: string | null }; revision: string; storage: string };
type View = "Overview" | "Orders" | "Dispatch" | "Sellers" | "Products" | "Promo codes" | "Import report";
const VIEWS: { id: View; icon: string; ka: string }[] = [
  { id: "Overview", icon: "▦", ka: "მიმოხილვა" }, { id: "Orders", icon: "☰", ka: "შეკვეთები" }, { id: "Dispatch", icon: "⇢", ka: "კურიერები" }, { id: "Sellers", icon: "⌂", ka: "მაღაზიები" },
  { id: "Products", icon: "▤", ka: "პროდუქტები" }, { id: "Promo codes", icon: "%", ka: "პრომოკოდები" }, { id: "Import report", icon: "⇩", ka: "იმპორტის ანგარიში" },
];
const MARKET_VIEWS: View[] = ["Orders", "Sellers", "Promo codes"];
/** Views that work with server data and don't need the catalog to load first. */
const STANDALONE_VIEWS: View[] = ["Dispatch"];
const HEADINGS: Record<View, { ka: [string, string]; en: [string, string] }> = {
  Overview: { ka: ["მარკეტი ერთი შეხედვით", "გაყიდვები, მაღაზიები და კატალოგის მდგომარეობა ერთ სივრცეში."], en: ["The market at a glance", "Sales, shops and catalog health in one place."] },
  Orders: { ka: ["ყველა შეკვეთა, ყველა მაღაზია", "ადევნეთ თვალი შეკვეთებს თბილისის მასშტაბით და ჩაერიეთ, როცა საჭიროა."], en: ["Every order, every shop", "Follow orders across Tbilisi and step in when one needs help."] },
  Dispatch: { ka: ["კურიერის გამოძახება", "შეფუთული გზავნილებისთვის კურიერის დაჯავშნა და მიტანის თვალყურის დევნება."], en: ["Courier dispatch", "Book couriers for packed parcels and follow each delivery."] },
  Sellers: { ka: ["მაღაზიები მარკეტზე", "განიხილეთ ახალი მაღაზიები, შეაჩერეთ პრობლემური და ნახეთ თითოეულის შედეგები."], en: ["The shops behind the market", "Review new shops, pause one that needs attention, and see how each is doing."] },
  Products: { ka: ["პროდუქტების კატალოგი", "იპოვეთ პროდუქტი და განაახლეთ მონაცემები, ფასი და მარაგი."], en: ["Your product catalog", "Find a product and keep its details, price and stock in shape."] },
  "Promo codes": { ka: ["პრომოკოდები", "რისი გამოყენება შეუძლიათ მყიდველებს კალათაში."], en: ["Promo codes", "What customers can redeem at checkout."] },
  "Import report": { ka: ["იმპორტის შემოწმება", ""], en: ["Import validation", ""] },
};
const FIELD_KA: Record<string, string> = {
  product_category: "კატეგორია", brand: "ბრენდი", purchase_price: "თვითღირებულება", discount_price: "ფასდაკლებული ფასი",
  warranty_months: "გარანტია", barcode: "ბარკოდი", product_image: "მთავარი ფოტო", shop_sku: "SKU", product_description: "აღწერა",
};
/** Import messages are written "ქართული / English"; show the part for the current language. */
const pickLang = (msg: string, lang: Lang) => {
  const i = msg.lastIndexOf(" / ");
  if (i < 0) return msg;
  return lang === "ka" ? msg.slice(0, i) : msg.slice(i + 3);
};
/** The admin API answers in English; translate the messages people see. */
const SERVER_KA: [RegExp, string][] = [
  [/please sign in/i, "გთხოვთ, შეხვიდეთ სისტემაში."],
  [/catalog storage is unavailable/i, "კატალოგის საცავი მიუწვდომელია. შეამოწმეთ Netlify Blobs-ის კონფიგურაცია."],
  [/changed in another session/i, "კატალოგი სხვა სესიაში შეიცვალა. განაახლეთ და სცადეთ თავიდან."],
  [/another editor saved first/i, "სხვა რედაქტორმა პირველმა შეინახა. განაახლეთ კატალოგი და სცადეთ თავიდან."],
  [/product not found/i, "პროდუქტი ვერ მოიძებნა."],
  [/save failed/i, "შენახვა ვერ მოხერხდა. განაახლეთ გვერდი და შეამოწმეთ, სანამ თავიდან სცდით."],
  [/price must be between/i, "ფასი უნდა იყოს 0.01-დან 10 000 000 ₾-მდე."],
  [/stock must be a whole number/i, "მარაგი უნდა იყოს მთელი რიცხვი 0-დან 1 000 000-მდე."],
  [/original price must be higher/i, "ძველი ფასი გასაყიდზე მეტი უნდა იყოს, ან დატოვეთ ცარიელი."],
  [/choose a valid category/i, "აირჩიეთ სწორი კატეგორია."],
  [/check name|check brand|check category/i, "შეამოწმეთ შევსებული ველები."],
  [/set admin_password/i, "სერვერზე დააყენეთ ADMIN_PASSWORD (მინ. 20 სიმბოლო)."],
  [/invalid origin/i, "მოთხოვნა უარყოფილია (არასწორი წყარო)."],
  [/too large/i, "მოთხოვნა ძალიან დიდია."],
];

async function api(url: string, options?: RequestInit) {
  const response = await fetch(url, { ...options, cache: "no-store", headers: { "Content-Type": "application/json", ...options?.headers } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? "Request failed. Please try again.");
  return body;
}

export function AdminDashboard({ initialView = "Overview" }: { initialView?: View } = {}) {
  const { lang, tx } = useStore();
  const money = (n: number) => formatPrice(n, lang);
  const serverMsg = (m: string) => (lang === "ka" ? SERVER_KA.find(([re]) => re.test(m))?.[1] ?? "მოთხოვნა ვერ შესრულდა. სცადეთ თავიდან." : m);
  const [auth, setAuth] = useState<"loading" | "setup" | "login" | "ready">("loading");
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [view, setView] = useState<View>(initialView);
  const [query, setQuery] = useState("");
  const [stock, setStock] = useState("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("name");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [editError, setEditError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<"" | "empty" | "space" | "short" | "wrong">("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const localMarket = useMarket();
  // Shared sandbox: the admin sees every order stored on the server, not just this browser's.
  const [serverOrders, setServerOrders] = useState<MarketOrder[] | null>(null);
  const [ordersError, setOrdersError] = useState("");
  const loadServerOrders = useCallback(async () => {
    try { setServerOrders(await api("/api/admin/orders")); setOrdersError(""); }
    catch (e) { setOrdersError(serverMsg((e as Error).message)); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);
  useVisiblePolling(loadServerOrders, 30_000, localMarket.sharedCommerce && auth === "ready");
  const market = useMemo(() => localMarket.sharedCommerce
    ? { ...localMarket, orders: serverOrders ?? [], reloadOrders: loadServerOrders }
    : localMarket, [localMarket, serverOrders, loadServerOrders]);
  const isMarket = MARKET_VIEWS.includes(view);
  const pendingShops = market.sellers.filter(x => x.status === "pending").length;
  const openOrders = market.orders.filter(o => o.status === "new").length;
  const viewName = (v: View) => lang === "ka" ? VIEWS.find(x => x.id === v)!.ka : v;

  useEffect(() => { api("/api/admin/session").then(result => {
    setAuth(!result.configured ? "setup" : result.authenticated ? "ready" : "login");
  }).catch(e => { setAuth("login"); setError(e.message); }); }, []);
  useEffect(() => { if (auth === "ready") void reload(); }, [auth]);
  useEffect(() => { if (editing) dialog.current?.showModal(); else dialog.current?.close(); }, [editing]);

  async function reload() {
    setBusy(true); setError("");
    try { setCatalog(await api("/api/admin/catalog")); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  function passwordProblem(value: string): typeof passwordError {
    if (!value) return "empty";
    if (/^\s|\s$/.test(value)) return "space";
    if (value.length < 20) return "short";
    return "";
  }
  const passwordMessage = {
    "": "",
    empty: tx("შეიყვანეთ ადმინისტრატორის პაროლი.", "Enter the admin password."),
    space: tx("წაშალეთ ჰარი პაროლის დასაწყისში ან ბოლოში.", "Remove the space at the start or end of the password."),
    short: tx(`პაროლი მინიმუმ 20 სიმბოლოა. თქვენ შეიყვანეთ ${password.length}.`, `The admin password has at least 20 characters. You've entered ${password.length}.`),
    wrong: tx("პაროლი არასწორია. შეამოწმეთ და სცადეთ თავიდან.", "That password isn’t right. Check it and try again."),
  }[passwordError];
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const problem = passwordProblem(password);
    if (problem) { setPasswordError(problem); passwordInput.current?.focus(); return; }
    setBusy(true); setPasswordError("");
    try { await api("/api/admin/session", { method: "POST", body: JSON.stringify({ password }) }); setPassword(""); setAuth("ready"); }
    catch (e) {
      const message = (e as Error).message;
      if (/incorrect password/i.test(message)) { setPasswordError("wrong"); passwordInput.current?.select(); }
      else setError(message);
    }
    finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true); setError("");
    try { await api("/api/admin/session", { method: "DELETE" }); setCatalog(null); setEditing(null); setAuth("login"); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!editing || !catalog) return;
    setBusy(true); setEditError("");
    const form = new FormData(event.currentTarget);
    const product = Object.fromEntries(form);
    try {
      const result = await api("/api/admin/catalog", { method: "PATCH", body: JSON.stringify({
        id: editing.id, revision: catalog.revision,
        product: { ...product, price: Number(product.price), stock: Number(product.stock), oldPrice: product.oldPrice === "" ? null : Number(product.oldPrice) },
      }) });
      setCatalog(result); setNotice(tx(`„${editing.name.ka}“ შენახულია (${result.storage}).`, `${editing.name.en} saved to ${result.storage}.`)); setEditing(null);
    } catch (e) { setEditError((e as Error).message); }
    finally { setBusy(false); }
  }
  function exportCatalog() {
    if (!catalog) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(catalog.document, null, 2)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = "tbilisi-admin-catalog.json"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice(tx("კატალოგი ჩამოიტვირთა (JSON).", "Catalog JSON exported."));
  }
  const products = catalog?.document.products ?? [];
  const low = products.filter(p => p.stock > 0 && p.stock <= 5);
  const out = products.filter(p => p.stock === 0);
  const filtered = useMemo(() => products.filter(p => {
    const matches = `${p.name.en} ${p.name.ka} ${p.brand} ${p.sku ?? p.id}`.toLowerCase().includes(query.trim().toLowerCase());
    return matches && (category === "all" || topOf(p.category) === category) &&
      (stock === "all" || (stock === "low" && p.stock > 0 && p.stock <= 5) || (stock === "out" && p.stock === 0) || (stock === "available" && p.stock > 5));
  }).sort((a, b) => sort === "stock" ? a.stock - b.stock : sort === "price" ? b.price - a.price : a.name[lang].localeCompare(b.name[lang], lang)), [products, query, category, stock, sort, lang]);
  const categoryCounts = NODES.filter(n => !n.parent).map(n => ({ ...n, count: products.filter(p => topOf(p.category) === n.id).length })).sort((a, b) => b.count - a.count).filter(n => n.count);
  function showStock(value: string) { setStock(value); setCategory("all"); setQuery(""); setView("Products"); }
  const units = (n: number) => tx(`${n} ც.`, `${n} ${n === 1 ? "unit" : "units"}`);
  const savedAt = (iso: string) => new Date(iso).toLocaleString(lang === "ka" ? "ka-GE" : "en-GB", { timeZone: "Asia/Tbilisi" });

  if (auth !== "ready") return <main lang={lang} className={s.login}>
    <section className={s.loginCard}>
      <span className={s.loginBrand}><LogoMark size={52} /><Wordmark height={42} /></span>
      <p className={s.eyebrow}>{tx("ადმინისტრირება", "Admin")}</p>
      <h1>{tx("მარკეტის მართვა", "Run the market")}</h1><p className={s.muted}>{tx("მართეთ კატალოგი, მაღაზიები და შეკვეთები, განაახლეთ მარაგი და შეამოწმეთ იმპორტი.", "Manage the catalog, shops and orders, keep stock up to date and review supplier imports.")}</p>
      {auth === "loading" ? <p role="status">{tx("სესიის შემოწმება…", "Checking your session…")}</p> : auth === "setup" ? <div className={s.banner}>{tx("ადმინისტრატორის წვდომა ჯერ არ არის გამართული. სერვერზე დააყენეთ ", "Admin access isn’t configured yet. Set the server’s ")}<code>ADMIN_PASSWORD</code>{tx(" (შემთხვევითი პაროლი, მინიმუმ 20 სიმბოლო) და თავიდან გამოაქვეყნეთ საიტი.", " to a random password of at least 20 characters, then redeploy.")}</div> :
        <form onSubmit={login} className={s.loginForm} noValidate>
          <div className={s.passwordField}>
            <label htmlFor="admin-password">{tx("ადმინისტრატორის პაროლი", "Admin password")}</label>
            <div className={s.passwordRow}>
              <input ref={passwordInput} id="admin-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" spellCheck={false} autoCapitalize="none"
                value={password} disabled={busy} aria-invalid={passwordError ? true : undefined} aria-describedby={["admin-password-hint", passwordError && "admin-password-error", capsLock && "admin-password-caps"].filter(Boolean).join(" ")}
                className={passwordError ? s.invalid : undefined}
                onChange={e => { setPassword(e.target.value); if (passwordError) setPasswordError(""); }}
                onKeyUp={e => setCapsLock(e.getModifierState("CapsLock"))} onBlur={() => setCapsLock(false)} />
              <button type="button" className={s.revealButton} onClick={() => setShowPassword(v => !v)} aria-pressed={showPassword} aria-controls="admin-password">{showPassword ? tx("დამალვა", "Hide") : tx("ჩვენება", "Show")}</button>
            </div>
            <p id="admin-password-hint" className={s.fieldHint}>{tx("მინიმუმ 20 სიმბოლო, როგორც მითითებულია ", "At least 20 characters, as set in ")}<code>ADMIN_PASSWORD</code>{tx("-ში.", ".")}</p>
            {capsLock && <p id="admin-password-caps" className={s.fieldHint}>{tx("Caps Lock ჩართულია.", "Caps Lock is on.")}</p>}
            {passwordError && <p id="admin-password-error" role="alert" className={s.fieldError}>{passwordMessage}</p>}
          </div>
          <button disabled={busy} className={s.primary}>{busy ? tx("შესვლა…", "Signing in…") : tx("შესვლა", "Sign in")}</button>
        </form>}
      {error && <p role="alert" className={s.error}>{serverMsg(error)}</p>}
      <Link href="/">{tx("მაღაზიაში დაბრუნება", "Back to storefront")}</Link>
    </section>
  </main>;

  const head = HEADINGS[view][lang];
  return <div className={s.app} lang={lang}>
    <aside className={s.sidebar}>
      <Link href="/admin" className={s.brand} aria-label="თბილისი მარკეტი · ადმინისტრირება"><span className={s.brandRow}><LogoMark size={42} /><Wordmark height={36} /></span><small>{tx("ადმინისტრირება", "Admin workspace")}</small></Link>
      <p className={s.navLabel}>{tx("მართვა", "Manage")}</p>
      <nav aria-label={tx("ადმინის მენიუ", "Admin navigation")}>{VIEWS.map(({ id: item, icon }) => { const badge = item === "Import report" ? report.summary.errors : item === "Sellers" ? pendingShops : item === "Orders" ? openOrders : 0; return <button key={item} aria-current={view === item ? "page" : undefined} onClick={() => setView(item)}><span aria-hidden="true">{icon}</span>{viewName(item)}{badge > 0 && <b aria-label={tx(`${badge} საჭიროებს ყურადღებას`, `${badge} need attention`)}>{badge}</b>}</button>; })}</nav>
      <div className={s.sideBottom}><div className={s.storeBadge}><span className={s.dot} />{catalog?.storage ?? tx("კავშირი…", "Connecting…")}<small>{tx("კატალოგის მუდმივი საცავი", "Persistent catalog workspace")}</small></div><Link href="/">{tx("მაღაზიის ნახვა", "Open storefront")}</Link><Link href="/store">{tx("გამყიდველის დაფა", "Seller board")}</Link><button onClick={logout} disabled={busy}>{tx("გასვლა", "Sign out")}</button></div>
    </aside>
    <main className={s.main} id="admin-main">
      <header className={s.topbar}><span>{tx("ადმინი", "Admin")} <span aria-hidden="true">/</span> <strong>{viewName(view)}</strong></span><span className={s.owner}>TM <span>{tx("ადმინისტრატორი", "Administrator")}</span></span></header>
      <div className={s.content}>
        <div className={s.heading}><div><h1>{head[0]}</h1><p className={s.muted}>{view === "Import report" ? tx(`ფაილის შემოწმების შედეგები: ${report.summary.file}`, `Validation results from ${report.summary.file}.`) : head[1]}</p></div>{!isMarket && !STANDALONE_VIEWS.includes(view) && <button className={s.primary} onClick={exportCatalog} disabled={!catalog || busy}>{tx("კატალოგის ექსპორტი", "Export catalog")}</button>}</div>
        {STANDALONE_VIEWS.includes(view) ? <div className={s.banner}><strong>საცდელი გარემო</strong><span>ჯავშნები იგზავნება QuickShipper-ის საცდელ სისტემაში: ნამდვილი კურიერი არ მოვა და თანხა არ ჩამოიჭრება.</span></div> : isMarket ? <DemoNote>{tx("შეკვეთები, მაღაზიები და გადახდები სანიმუშოა, პლუს ამ ბრაუზერის ვიტრინიდან გაკეთებული შეკვეთები. თქვენი გადაწყვეტილებები მხოლოდ ამ ბრაუზერში ინახება.", "Orders, shops and payouts are generated samples, plus any orders placed in this browser’s storefront. Decisions you make here are kept in this browser only.")}</DemoNote> : <div className={s.banner}><strong>{tx("კატალოგის საცავი", "Catalog workspace")}</strong><span>{tx("ცვლილებები აქ ინახება. ვიტრინა ჯერ ჩაშენებულ კატალოგს იყენებს, სანამ ახალი მონაცემთა წყარო არ მიუერთდება.", "Changes are saved here. The storefront still uses its bundled catalog until the new data source is connected.")}</span></div>}
        {error && <div role="alert" className={s.error}>{serverMsg(error)} <button onClick={reload} disabled={busy}>{tx("ხელახლა ცდა", "Retry / reload")}</button></div>}
        {notice && <div role="status" className={s.success}>{notice}<button aria-label={tx("შეტყობინების დახურვა", "Dismiss notification")} onClick={() => setNotice("")}>×</button></div>}
        {ordersError && market.sharedCommerce && view !== "Dispatch" && <div role="alert" className={s.error}>{ordersError}</div>}
        {view === "Dispatch" ? <DispatchView /> : view === "Orders" ? <OrdersView market={market} /> : view === "Sellers" ? <SellersView market={market} /> : view === "Promo codes" ? <PromosView market={market} /> : !catalog ? <section className={s.panel}><p role="status">{busy ? tx("კატალოგი იტვირთება…", "Loading your catalog…") : tx("კატალოგი მიუწვდომელია.", "Catalog unavailable.")}</p></section> : <>
          {view === "Overview" && <><h2 className={s.sectionTitle}>{tx("მარკეტი", "Marketplace")}</h2><MarketOverview market={market} go={setView} /><h2 className={s.sectionTitle}>{tx("კატალოგი", "Catalog")}</h2></>}
          <section className={s.stats} aria-label={tx("კატალოგის სტატისტიკა", "Catalog statistics")}>
            {[{ label: tx("პროდუქტი", "Products"), value: products.length, note: tx("კატალოგში", "Across your catalog"), color: "sky", action: "all" }, { label: tx("ერთეული მარაგში", "Units in stock"), value: products.reduce((n, p) => n + p.stock, 0), note: tx("ხელმისაწვდომი", "Available inventory"), color: "mint", action: "all" }, { label: tx("იწურება", "Running low"), value: low.length, note: tx("5 ერთეული ან ნაკლები", "5 units or fewer"), color: "ochre", action: "low" }, { label: tx("ამოწურულია", "Out of stock"), value: out.length, note: tx("საჭიროებს შევსებას", "Time to restock"), color: "rose", action: "out" }].map(item => <button key={item.label} className={`${s.stat} ${s[item.color]}`} onClick={() => showStock(item.action)}><span>{item.label}</span><strong>{item.value.toLocaleString(lang === "ka" ? "ka-GE" : "en-GB")}</strong><small>{item.note}</small></button>)}
          </section>
          {view === "Overview" && <>
            <div className={s.overviewGrid}>
              <section className={s.panel}><div className={s.panelHeading}><div><h2>{tx("ყურადღება სჭირდება", "Needs attention")}</h2><p className={s.muted}>{tx("მოამზადეთ თაროები შემდეგი შეკვეთისთვის.", "Keep your shelves ready for the next order.")}</p></div><button className={s.textButton} onClick={() => showStock("low")}>{tx("მარაგის ნახვა", "View inventory")}</button></div>
                {[...out, ...low].slice(0, 5).map(p => <button className={s.attentionRow} key={p.id} onClick={() => { setEditing(p); setEditError(""); }}><span className={s.productInitial}>{p.brand.slice(0, 2)}</span><span><strong>{p.name[lang]}</strong><small>{p.brand} · {p.sku ?? p.id}</small></span><span className={p.stock === 0 ? s.outBadge : s.lowBadge}>{p.stock === 0 ? tx("ამოწურულია", "Out of stock") : tx(`დარჩა ${p.stock}`, `${p.stock} left`)}</span></button>)}
                {!low.length && !out.length && <p className={s.empty}>{tx("ყველა პროდუქტს 5-ზე მეტი ერთეული აქვს.", "All products have more than five units in stock.")}</p>}
              </section>
              <section className={s.panel}><h2>{tx("კატალოგის შემადგენლობა", "Catalog mix")}</h2><p className={s.muted}>{tx("პროდუქტები განყოფილებების მიხედვით", "Products by department")}</p><div className={s.bars}>{categoryCounts.slice(0, 6).map(n => <button key={n.id} onClick={() => { setCategory(n.id); setStock("all"); setQuery(""); setView("Products"); }}><span>{n.name[lang]}<b>{n.count}</b></span><span className={s.track}><i style={{ width: `${n.count / Math.max(...categoryCounts.map(c => c.count)) * 100}%` }} /></span></button>)}</div></section>
            </div>
            <section className={s.importCallout}><div><p className={s.eyebrow}>{tx("ბოლო იმპორტი", "Latest supplier import")}</p><h2>{tx(`${report.summary.imported} პროდუქტი დაემატა. ${report.summary.skipped} საჭიროებს გადახედვას.`, `${report.summary.imported} products imported. ${report.summary.skipped} need a second look.`)}</h2><p>{tx("შემდეგ იმპორტამდე გადახედეთ შემოწმების შენიშვნებს.", "Review validation messages before your next import.")}</p></div><button onClick={() => setView("Import report")}>{tx("იმპორტის ნახვა", "Review import")}</button></section>
          </>}
          {view === "Products" && <section className={s.panel}>
            <div className={s.panelHeading}><div><h2>{tx("ყველა პროდუქტი", "All products")} <span className={s.count}>{products.length}</span></h2><p className={s.muted}>{tx("ფასები ლარში (₾)", "Prices in Georgian lari (₾)")}</p></div><button className={s.textButton} onClick={reload} disabled={busy}>{tx("კატალოგის განახლება", "Reload catalog")}</button></div>
            <div className={s.filters}>
              <label className={s.search}>{tx("პროდუქტის ძებნა", "Search products")}<input type="search" placeholder={tx("სახელი, SKU ან ბრენდი…", "Name, SKU or brand…")} value={query} onChange={e => setQuery(e.target.value)} /></label>
              <label>{tx("განყოფილება", "Department")}<select value={category} onChange={e => setCategory(e.target.value)}><option value="all">{tx("ყველა განყოფილება", "All departments")}</option>{NODES.filter(n => !n.parent).map(n => <option key={n.id} value={n.id}>{n.name[lang]}</option>)}</select></label>
              <label>{tx("მარაგი", "Stock")}<select value={stock} onChange={e => setStock(e.target.value)}><option value="all">{tx("ყველა", "All stock levels")}</option><option value="available">{tx("მარაგშია (6+)", "In stock (6+)")}</option><option value="low">{tx("იწურება (1–5)", "Low stock (1–5)")}</option><option value="out">{tx("ამოწურულია", "Out of stock")}</option></select></label>
              <label>{tx("დალაგება", "Sort by")}<select value={sort} onChange={e => setSort(e.target.value)}><option value="name">{tx("სახელით", "Name A–Z")}</option><option value="stock">{tx("მარაგი: ნაკლებიდან", "Stock: lowest first")}</option><option value="price">{tx("ფასი: ძვირიდან", "Price: highest first")}</option></select></label>
            </div>
            <div className={s.tableWrap}><table><caption className={s.srOnly}>{tx("პროდუქტების მარაგი და რედაქტირება", "Product inventory and editing actions")}</caption><thead><tr><th>{tx("პროდუქტი", "Product")}</th><th>{tx("კატეგორია", "Category")}</th><th>{tx("ფასი", "Price")}</th><th>{tx("მარაგი", "Stock")}</th><th>{tx("წყარო", "Source")}</th><th><span className={s.srOnly}>{tx("მოქმედებები", "Actions")}</span></th></tr></thead><tbody>{filtered.map(p => <tr key={p.id}><td><strong>{p.name[lang]}</strong><small>{p.brand} · {p.sku ?? p.id}</small></td><td>{getNode(p.category)?.name[lang] ?? p.category}</td><td className={s.price}>{money(p.price)}{p.oldPrice && <small><s>{money(p.oldPrice)}</s></small>}</td><td><span className={p.stock === 0 ? s.outBadge : p.stock <= 5 ? s.lowBadge : s.stockBadge}>{p.stock === 0 ? tx("ამოწურულია", "Out of stock") : units(p.stock)}</span></td><td><span className={s.sourceBadge}>{p.source === "import" ? tx("იმპორტი", "Imported") : tx("დემო", "Demo")}</span></td><td><button className={s.editButton} aria-label={tx(`რედაქტირება: ${p.name.ka}`, `Edit ${p.name.en}`)} onClick={() => { setEditing(p); setEditError(""); }}>{tx("რედაქტირება", "Edit")}</button></td></tr>)}</tbody></table></div>
            {!filtered.length && <div className={s.empty}><h3>{tx("პროდუქტი ვერ მოიძებნა", "No products match your filters")}</h3><p>{tx("სცადეთ სხვა სახელი ან გაასუფთავეთ ფილტრები.", "Try another name or clear the filters.")}</p><button onClick={() => { setQuery(""); setCategory("all"); setStock("all"); }}>{tx("ფილტრების გასუფთავება", "Clear filters")}</button></div>}
            <p className={s.tableFooter}>{tx(`ნაჩვენებია ${filtered.length} / ${products.length}`, `Showing ${filtered.length} of ${products.length} products`)}</p>
          </section>}
          {view === "Import report" && <section className={s.panel}><div className={s.panelHeading}><div><h2>{tx("შემოწმების შედეგები", "Import validation")}</h2><p className={s.muted}>{tx(`${report.summary.rows} მწკრივი · ${report.summary.errors} შეცდომა · ${report.summary.warnings} გაფრთხილება`, `${report.summary.rows} rows · ${report.summary.errors} errors · ${report.summary.warnings} warnings`)}</p></div><span className={s.sourceBadge}>{tx("ბოლო ანგარიში", "Last bundled report")}</span></div><div className={s.tableWrap}><table><thead><tr><th>{tx("დონე", "Level")}</th><th>{tx("მწკრივი / SKU", "Row / SKU")}</th><th>{tx("ველი", "Field")}</th><th>{tx("რა გასწორდეს", "What to fix")}</th></tr></thead><tbody>{report.issues.map((issue, i) => <tr key={i}><td><span className={issue.level === "error" ? s.outBadge : s.lowBadge}>{issue.level === "error" ? tx("შეცდომა", "Error") : tx("გაფრთხილება", "Warning")}</span></td><td><strong>{tx(`მწკრივი ${issue.row}`, `Row ${issue.row}`)}</strong><small>{issue.sku}</small></td><td>{lang === "ka" ? FIELD_KA[issue.field] ?? issue.field : issue.field}</td><td>{pickLang(issue.message, lang)}</td></tr>)}</tbody></table></div><div className={s.importHelp}><h3>{tx("ახალი ფაილის იმპორტი", "Importing a new supplier file")}</h3><p>{tx("გაუშვით იმპორტი ლოკალურად, გადახედეთ ანგარიშს და თავიდან ააწყვეთ საიტი.", "Run the import locally, review the generated report, and rebuild the storefront.")}</p><code>npm run import -- path/to/products.xlsx</code><p>{tx("ეს ანგარიში აწყობის დროს შექმნილი ასლია; აქ პროდუქტის რედაქტირება იმპორტს თავიდან არ უშვებს.", "This report is the build-time snapshot; editing a product here does not rerun the importer.")}</p></div></section>}
          <footer className={s.footer}>{tx("თბილისი მარკეტი · კატალოგის საცავი", "Tbilisi Market · Catalog workspace")}<span>{catalog.document.updatedAt ? tx(`ბოლოს შენახულია ${savedAt(catalog.document.updatedAt)} (თბილისი)`, `Last saved ${savedAt(catalog.document.updatedAt)} (Tbilisi)`) : tx("ჩატვირთულია ჩაშენებული კატალოგიდან", "Loaded from the bundled catalog")}</span></footer>
        </>}
      </div>
    </main>
    <dialog ref={dialog} className={s.dialog} aria-labelledby="edit-product-title" onCancel={e => { if (busy) e.preventDefault(); else setEditing(null); }} onClose={() => setEditing(null)}>
      {editing && <form key={editing.id} onSubmit={save}><div className={s.panelHeading}><div><p className={s.eyebrow}>{tx("პროდუქტის მონაცემები", "Product details")}</p><h2 id="edit-product-title">{tx("პროდუქტის რედაქტირება", "Edit product")}</h2></div><button type="button" aria-label={tx("დახურვა", "Close editor")} disabled={busy} onClick={() => setEditing(null)}>×</button></div><p className={s.muted}>{editing.sku ?? editing.id} · {tx("ცვლილებები კატალოგის საცავში შეინახება.", "Changes save to your catalog workspace.")}</p><fieldset disabled={busy} className={s.editFields}>
        <label>{tx("სახელი ქართულად", "Georgian name")}<input name="nameKa" lang="ka" defaultValue={editing.name.ka} maxLength={200} required /></label><label>{tx("სახელი ინგლისურად", "English name")}<input name="nameEn" lang="en" defaultValue={editing.name.en} maxLength={200} required /></label>
        <label>{tx("ბრენდი", "Brand")}<input name="brand" defaultValue={editing.brand} maxLength={200} required /></label><label>{tx("კატეგორია", "Category")}<select name="category" defaultValue={editing.category}>{NODES.map(n => <option key={n.id} value={n.id}>{n.path[lang]}</option>)}</select></label>
        <div className={s.fieldRow}><label>{tx("ფასი (₾)", "Price (₾)")}<input name="price" type="number" min="0.01" max="10000000" step="0.01" defaultValue={editing.price} required /></label><label>{tx("ძველი ფასი (არასავალდებულო)", "Original price (optional)")}<input name="oldPrice" type="number" min="0.01" max="10000000" step="0.01" defaultValue={editing.oldPrice ?? ""} /></label></div>
        <label>{tx("მარაგი", "Stock quantity")}<input name="stock" type="number" min="0" max="1000000" step="1" defaultValue={editing.stock} required /></label>
      </fieldset>{editError && <p role="alert" className={s.error}>{serverMsg(editError)}</p>}<div className={s.dialogActions}><button type="button" disabled={busy} onClick={() => setEditing(null)}>{tx("გაუქმება", "Cancel")}</button><button className={s.primary} disabled={busy}>{busy ? tx("ინახება…", "Saving…") : tx("შენახვა", "Save changes")}</button></div></form>}
    </dialog>
  </div>;
}
