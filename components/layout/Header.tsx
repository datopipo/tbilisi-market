"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductImage } from "@/components/product/ProductImage";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { AccountModal } from "@/components/account/AccountModal";
import { Overlay } from "@/components/ui/Overlay";
import { BoltIcon, CartIcon, ChevronRight, CloseIcon, HeartIcon, MenuIcon, PhoneIcon, UserIcon } from "@/components/ui/icons";
import { CATEGORIES } from "@/lib/categories";
import { DistrictSelector } from "./DistrictSelector";
import { LanguageToggle } from "./LanguageToggle";
import { SearchBar } from "./SearchBar";

export const SUPPORT_PHONE = "+995 32 2 47 00 00"; // demo number

function Logo() {
  const { t } = useStore();
  return (
    <Link href="/" className="flex min-h-11 min-w-11 shrink-0 items-center rounded-xl px-1" aria-label={`${t.brand} — ${t.home}`}>
      <span className="sm:hidden"><BrandLogo height={48} /></span>
      <span className="hidden sm:inline-flex"><BrandLogo height={62} /></span>
    </Link>
  );
}

function CountBadge({ count, label }: { count: number; label: string }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-carmine px-1 text-[11px] font-bold text-white ring-2 ring-paper">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

export function Header() {
  const { t, tx, lang, cartCount, wishlist, setCartOpen, hydrated } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountNotice, setAccountNotice] = useState<string | undefined>();

  // Google sign-in returns to "/?signin=…": confirm success, or reopen the pop-up with what went wrong.
  useEffect(() => {
    const url = new URL(window.location.href);
    const result = url.searchParams.get("signin");
    if (!result) return;
    url.searchParams.delete("signin");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    if (result === "google-ok") {
      for (const key of ["tm:profile", "tm:addresses", "tm:orders", "tm:wishlist", "tm:market", "tm:recent"]) localStorage.removeItem(key);
      window.location.reload();
      return;
    }
    const messages: Record<string, string> = {
      "google-cancelled": tx("Google-ით შესვლა გაუქმდა.", "Google sign-in was cancelled."),
      "google-unavailable": tx("Google-ით შესვლა ჯერ არ არის ჩართული. შედი ელფოსტით.", "Google sign-in isn't switched on yet. Sign in with email."),
      "google-failed": tx("Google-ით შესვლა ვერ მოხერხდა. სცადე თავიდან.", "Google sign-in didn't work. Try again."),
    };
    setAccountNotice(messages[result]);
    setAccountOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        {t.skipToContent}
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 shadow-card backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-1 px-3 py-2 sm:gap-3 sm:px-6 lg:gap-5 lg:py-4">
          <button
            type="button"
            className="-ml-1.5 grid h-11 w-11 place-items-center rounded-xl hover:bg-paper-2"
            onClick={() => setMenuOpen(true)}
            aria-label={t.allCategories}
            aria-expanded={menuOpen}
          >
            <MenuIcon />
          </button>
          <Logo />
          <DistrictSelector className="hidden shrink-0 lg:block" />
          <SearchBar className="hidden min-w-0 flex-1 md:block" />
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2 md:ml-0">
            <LanguageToggle className="hidden shrink-0 sm:inline-flex" />
            <button type="button" onClick={() => setAccountOpen(true)} aria-haspopup="dialog" className="hidden h-11 items-center gap-2 rounded-xl px-2.5 text-sm font-medium hover:bg-paper-2 xl:flex">
              <UserIcon />
              <span>{t.account}</span>
            </button>
            <button type="button" onClick={() => setAccountOpen(true)} aria-haspopup="dialog" className="grid h-11 w-11 place-items-center rounded-xl hover:bg-paper-2 max-[379px]:hidden xl:hidden" aria-label={t.account}>
              <UserIcon />
            </button>
            <Link href="/account/wishlist" className="relative grid h-11 w-11 place-items-center rounded-xl hover:bg-paper-2" aria-label={t.wishlist}>
              <HeartIcon />
              {hydrated && <CountBadge count={wishlist.length} label={t.wishlist} />}
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative flex h-11 shrink-0 items-center gap-2 rounded-full bg-plum px-3.5 text-white hover:bg-plum-700 lg:px-5"
              aria-label={`${t.cart}${hydrated && cartCount ? `, ${cartCount} ${t.items}` : ""}`}
            >
              <CartIcon />
              <span className="hidden text-sm font-semibold lg:inline">{t.cart}</span>
              {hydrated && <CountBadge count={cartCount} label={t.items} />}
            </button>
          </div>
        </div>

        <div className="px-4 pb-2 md:hidden">
          <SearchBar />
        </div>
      </header>
      {/* Category tabs scroll away with the page; only the logo and search stay pinned */}
      <div className="border-b border-line bg-paper">
        <CategoryNav />
      </div>

      <Overlay open={menuOpen} onClose={() => setMenuOpen(false)} labelledBy="mobile-menu-title" variant="sheet">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-paper px-5 py-4 sm:px-7">
          <h2 id="mobile-menu-title" className="font-display text-xl font-bold tracking-tight sm:text-2xl">{t.allCategories}</h2>
          <button type="button" onClick={() => setMenuOpen(false)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-paper-2 hover:bg-line" aria-label={t.close}>
            <CloseIcon />
          </button>
        </div>
        <div className="px-4 pb-5 pt-4 sm:px-7">
          <nav aria-label={t.allCategories}>
            <ul className="grid gap-2">
              {CATEGORIES.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/category/${c.id}`}
                    onClick={() => setMenuOpen(false)}
                    className={`group flex h-full min-h-20 items-center gap-3 rounded-2xl p-2.5 text-sm font-semibold transition-shadow hover:shadow-card ${c.tint}`}
                  >
                    <ProductImage src={c.image} alt="" sizes="48px" className="h-14 w-12 shrink-0 rounded-t-full rounded-b-md" />
                    <span className="min-w-0 flex-1">{c.name[lang]}</span>
                    <ChevronRight size={16} className="shrink-0 text-ink-2" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-4">
            <LanguageToggle />
          </div>
          <div className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
            <button type="button" onClick={() => { setMenuOpen(false); setAccountOpen(true); }} className="flex w-full items-center gap-2 rounded-xl px-2 py-2.5 text-left hover:bg-paper-2"><UserIcon size={18} /> {t.account}</button>
            <Link href="/account/orders" onClick={() => setMenuOpen(false)} className="block rounded-xl px-2 py-2.5 hover:bg-paper-2">{t.footerTrack}</Link>
            <a href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`} className="flex items-center gap-2 rounded-xl px-2 py-2.5 hover:bg-paper-2"><PhoneIcon size={18} /> {SUPPORT_PHONE}</a>
          </div>
        </div>
      </Overlay>

      <AccountModal open={accountOpen} onClose={() => { setAccountOpen(false); setAccountNotice(undefined); }} notice={accountNotice} />
    </>
  );
}

function CategoryNav() {
  const { t } = useStore();
  const pathname = usePathname();
  // Highlight the tab the moment it's clicked, before the next page has arrived.
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => setPending(null), [pathname]);
  const links = [
    { href: "/deals", label: t.dailyDeals },
    { href: "/new", label: t.newArrivals },
    { href: "/popular", label: t.popularProducts },
    { href: "/georgian", label: t.localPicks },
  ];

  return (
    <nav aria-label={t.allCategories} className="border-t border-line bg-paper-2">
      <div className="mx-auto flex max-w-7xl items-center gap-5 sm:px-6">
        <ul className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto px-2 text-sm sm:px-0">
          {links.map(({ href, label }) => {
            const active = pending ? pending === href : pathname === href;
            return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                prefetch
                onClick={() => { if (pathname !== href) setPending(href); }}
                aria-current={pathname === href ? "page" : undefined}
                className={`flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-t-[24px] px-4 font-semibold sm:px-6 ${active ? "bg-plum text-white hover:bg-plum-700" : "hover:text-plum"}`}
              >
                {href === "/deals" && <BoltIcon size={16} className={active ? "text-white" : "text-carmine"} />}
                {label}
              </Link>
            </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
