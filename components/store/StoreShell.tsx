"use client";

import { SellerOrdersOnly } from "./SellerOrdersOnly";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { useMarket, type MarketSeller } from "@/components/market/useMarket";
import { CartIcon, GlobeIcon, LogoMark, WalletIcon } from "@/components/ui/icons";
import { getDistrict } from "@/lib/delivery";
import { Wordmark } from "@/components/ui/Wordmark";
import { NotificationsButton, useLiveSaleAlerts } from "./SaleNotifications";

type Board = ReturnType<typeof useMarket> & { seller: MarketSeller };
const BoardContext = createContext<Board | null>(null);

export function useSellerBoard(): Board {
  const v = useContext(BoardContext);
  if (!v) throw new Error("useSellerBoard must be used inside StoreShell");
  return v;
}

const HomeGlyph = (p: { size?: number }) => (
  <svg width={p.size ?? 20} height={p.size ?? 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 10.5 12 4l8 6.5V20H4Z" /><path d="M10 20v-5h4v5" />
  </svg>
);
const BoxGlyph = (p: { size?: number }) => (
  <svg width={p.size ?? 20} height={p.size ?? 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5Z" /><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
  </svg>
);
const GearGlyph = (p: { size?: number }) => (
  <svg width={p.size ?? 20} height={p.size ?? 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" />
  </svg>
);

const NAV = [
  { href: "/store", ka: "მიმოხილვა", en: "Overview", short: { ka: "მთავარი", en: "Home" }, Icon: HomeGlyph },
  { href: "/store/orders", ka: "შეკვეთები", en: "Orders", short: { ka: "შეკვეთები", en: "Orders" }, Icon: CartIcon },
  { href: "/store/products", ka: "პროდუქტები", en: "Products", short: { ka: "პროდუქტი", en: "Products" }, Icon: BoxGlyph },
  { href: "/store/payouts", ka: "ანგარიშსწორება", en: "Payouts", short: { ka: "თანხები", en: "Payouts" }, Icon: WalletIcon },
  { href: "/store/settings", ka: "მაღაზიის პარამეტრები", en: "Shop settings", short: { ka: "პარამეტრი", en: "Settings" }, Icon: GearGlyph },
];

export function StoreShell({ children }: { children: ReactNode }) {
  const market = useMarket();
  const { tx, lang } = useStore();
  const pathname = usePathname() ?? "/store";
  const seller = market.sellers.find((s) => s.id === market.state.session && s.status !== "pending");

  if (!market.hydrated) {
    if (market.syncError) return (
      <div className="grid min-h-dvh place-items-center bg-paper px-4">
        <div role="alert" className="max-w-md rounded-2xl border border-line bg-card p-6 text-center shadow-card">
          <h1 className="font-display text-xl font-semibold">{tx("შეკვეთები ვერ ჩაიტვირთა", "Orders couldn't load")}</h1>
          <p className="mt-2 text-sm text-ink-2">{tx("სერვერმა დროულად არ უპასუხა. სცადეთ თავიდან ცოტა ხანში. თუ პრობლემა გრძელდება, შეამოწმეთ საიტის მონაცემთა საცავი.", "The server didn't answer in time. Try again shortly; if it keeps happening, check the site's data storage.")}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-5 inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-2">{tx("თავიდან ცდა", "Try again")}</button>
        </div>
      </div>
    );
    return <div className="grid min-h-dvh place-items-center bg-paper" role="status"><span className="text-sm text-ink-3">{tx("იტვირთება…", "Loading…")}</span></div>;
  }
  if (!seller) return <SellerSignIn market={market} />;

  return <div className="min-h-dvh bg-paper">
    <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <Link href="/store" className="flex min-w-0 shrink items-center gap-0" aria-label={tx("თბილისი მარკეტი · გამყიდველის დაფა", "Tbilisi Market · Seller board")}><LogoMark size={40} /><Wordmark height={29} className="hidden sm:block" /></Link>
        <div className="ml-auto min-w-0 text-right leading-tight">
          <p className="truncate text-sm font-semibold">{seller.settings.name[lang]}</p>
          <p className="truncate text-xs text-ink-3">{tx("გამყიდველის დაფა", "Seller board")}{market.sharedCommerce ? "" : tx(" · დემო", " · demo")}</p>
        </div>
        <button type="button" className="min-h-11 shrink-0 rounded-full border border-line px-4 text-sm font-medium hover:border-ink-3" onClick={() => market.update(s => ({ ...s, session: null }))}>{tx("გასვლა","Sign out")}</button>
      </div>
    </header>
    <main id="store-main" className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <SellerOrdersOnly key={seller.id} sellerId={seller.id} market={market} />
    </main>
  </div>;
}

function SellerSignIn({ market }: { market: ReturnType<typeof useMarket> }) {
  const { tx, lang } = useStore();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const choose = (id: string) => market.update((s) => ({ ...s, session: id }));
  if (market.sharedCommerce) return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="font-display text-3xl">{tx("მაღაზიაში შესვლა", "Shop sign-in")}</h1>
      <form className="mt-6 grid gap-4" onSubmit={async e => {
        e.preventDefault(); setBusy(true); setError("");
        const id = new FormData(e.currentTarget).get("sellerId") as string;
        try { await market.login(id, password); setPassword(""); } catch (e) { setError(e instanceof Error ? e.message : "Sign-in failed."); } finally { setBusy(false); }
      }}>
        <label>{tx("მაღაზია", "Shop")}<select name="sellerId" className="mt-1 min-h-12 w-full rounded-xl border border-line bg-card px-3">{market.sellers.filter(s => s.status === "active").map(s => <option key={s.id} value={s.id}>{s.name[lang]}</option>)}</select></label>
        <label>{tx("პაროლი", "Password")}<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} className="mt-1 min-h-12 w-full rounded-xl border border-line px-3" /></label>
        {error && <p role="alert" className="text-carmine">{error}</p>}
        <button disabled={busy} className="min-h-12 rounded-full bg-ink text-white disabled:opacity-50">{busy ? "…" : tx("შესვლა", "Sign in")}</button>
      </form>
    </div>
  );
  return (
    <div className="min-h-dvh bg-paper px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-0" aria-label="თბილისი მარკეტი"><LogoMark size={46} /><Wordmark height={38} /></Link>
        </div>
        <h1 className="mt-10 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{tx("გამყიდველის დაფა", "Seller board")}</h1>
        <p className="mt-3 max-w-prose text-ink-2">{tx("შეკვეთების მიღება, მარაგის განახლება და გადახდების ნახვა ერთ სივრცეში.", "Take orders, keep stock up to date and see your payouts in one place.")}</p>
        <div className="mt-6 rounded-2xl border border-ochre/60 bg-ochre-50 p-4 text-sm text-ochre-700">
          <strong className="font-semibold">{tx("დემო შესვლა.", "Demo sign-in.")}</strong>{" "}
          {tx("პაროლი არ არის საჭირო: აირჩიეთ სანიმუშო მაღაზია. ნამდვილი გამყიდველის ანგარიშები სერვერთან ერთად დაემატება.", "No password needed: pick a sample shop. Real seller accounts come with the server.")}
        </div>
        <h2 className="mt-8 text-sm font-semibold text-ink-2">{tx("აირჩიეთ მაღაზია", "Choose a shop")}</h2>
        <ul className="mt-3 grid gap-3">
          {market.sellers.map((s) => {
            const pending = s.status === "pending";
            return (
              <li key={s.id}>
                <button type="button" disabled={pending} onClick={() => choose(s.id)}
                  className="flex w-full min-w-0 items-center gap-4 rounded-2xl border border-line bg-card p-4 text-left shadow-card transition enabled:hover:border-azul disabled:cursor-not-allowed disabled:opacity-70">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-50 font-semibold text-rose-700" aria-hidden="true">{s.settings.name[lang].slice(0, 1)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{s.settings.name[lang]}</span>
                    <span className="block text-sm text-ink-3">{s.about[lang]}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${pending ? "bg-ochre-50 text-ochre-700" : s.status === "paused" ? "bg-rose-50 text-rose-700" : "bg-mint-50 text-leaf"}`}>
                    {pending ? tx("განხილვაში", "In review") : s.status === "paused" ? tx("შეჩერებული", "Paused") : tx("შესვლა", "Sign in")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-sm text-ink-3">{tx("განხილვაში მყოფ მაღაზიას ადმინისტრატორი ამტკიცებს /admin-ში.", "Shops in review are approved by an administrator at /admin.")}</p>
      </div>
    </div>
  );
}
