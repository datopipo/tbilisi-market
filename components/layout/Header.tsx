"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { Wordmark } from "@/components/ui/Wordmark";
import { Overlay } from "@/components/ui/Overlay";
import { BoltIcon, CartIcon, ChevronRight, CloseIcon, HeartIcon, LogoMark, MenuIcon, PhoneIcon, UserIcon } from "@/components/ui/icons";
import { CATEGORIES } from "@/lib/categories";
import { DistrictSelector } from "./DistrictSelector";
import { LanguageToggle } from "./LanguageToggle";
import { SearchBar } from "./SearchBar";

export const SUPPORT_PHONE = "+995 32 2 47 00 00"; // demo number

function Logo() {
  const { t } = useStore();
  return (
    <Link href="/" className="flex min-h-11 min-w-11 shrink-0 items-center gap-0" aria-label={`${t.brand} — ${t.home}`}>
      <LogoMark size={44} />
      <Wordmark height={29} className="hidden min-[420px]:block xl:hidden" />
      <Wordmark height={37} className="hidden xl:block" />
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
  const { t, lang, cartCount, wishlist, setCartOpen, hydrated } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        {t.skipToContent}
      </a>

      {/* Top bar */}
      <div className="bg-ink text-[12px] text-white/85">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <p className="flex min-w-0 items-center gap-2 truncate">
            <span className="rounded bg-ochre px-1.5 py-px text-[11px] font-bold text-ink">Demo</span>
            <span className="truncate">{t.demoBanner}</span>
          </p>
          <div className="hidden shrink-0 items-center gap-5 whitespace-nowrap lg:flex">
            <span className="flex items-center gap-1.5"><BoltIcon size={14} className="text-star" />{t.topbarDelivery}</span>
            <a href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`} className="flex items-center gap-1.5 hover:text-white">
              <PhoneIcon size={14} /> {SUPPORT_PHONE}
            </a>
            <Link href="/sell" className="hover:text-white">{t.topbarSell}</Link>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:gap-5">
          <button
            type="button"
            className="-ml-1.5 grid h-11 w-11 place-items-center rounded-xl hover:bg-paper-2 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label={t.menu}
            aria-expanded={menuOpen}
          >
            <MenuIcon />
          </button>
          <Logo />
          <DistrictSelector className="hidden lg:block" />
          <SearchBar className="hidden min-w-0 flex-1 md:block" />
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2 md:ml-0">
            <LanguageToggle className="hidden shrink-0 sm:inline-flex" />
            <Link href="/account" className="hidden h-11 items-center gap-2 rounded-xl px-2.5 text-sm font-medium hover:bg-paper-2 xl:flex">
              <UserIcon />
              <span>{t.account}</span>
            </Link>
            <Link href="/account" className="grid h-11 w-11 place-items-center rounded-xl hover:bg-paper-2 xl:hidden" aria-label={t.account}>
              <UserIcon />
            </Link>
            <Link href="/account/wishlist" className="relative grid h-11 w-11 place-items-center rounded-xl hover:bg-paper-2" aria-label={t.wishlist}>
              <HeartIcon />
              {hydrated && <CountBadge count={wishlist.length} label={t.wishlist} />}
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative flex h-11 shrink-0 items-center gap-2 rounded-full bg-ink px-3.5 text-white hover:bg-azul lg:px-5"
              aria-label={`${t.cart}${hydrated && cartCount ? `, ${cartCount} ${t.items}` : ""}`}
            >
              <CartIcon />
              <span className="hidden text-sm font-semibold lg:inline">{t.cart}</span>
              {hydrated && <CountBadge count={cartCount} label={t.items} />}
            </button>
          </div>
        </div>

        {/* Mobile search + district */}
        <div className="px-4 pb-1 md:hidden">
          <SearchBar />
          <DistrictSelector variant="bar" className="mt-1" />
        </div>
        <div className="mx-auto hidden max-w-7xl items-center px-4 pb-2 md:flex lg:hidden sm:px-6">
          <DistrictSelector />
        </div>

        <CategoryNav />
      </header>

      <Overlay open={menuOpen} onClose={() => setMenuOpen(false)} labelledBy="mobile-menu-title" variant="drawer-left">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 id="mobile-menu-title" className="font-display text-lg font-semibold">{t.menu}</h2>
          <button type="button" onClick={() => setMenuOpen(false)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-paper-2" aria-label={t.close}>
            <CloseIcon />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <div className="mb-4 flex items-center justify-between rounded-2xl bg-card p-3">
            <DistrictSelector />
            <LanguageToggle />
          </div>
          <p className="mb-1 px-2 text-xs font-semibold text-ink-3">{t.allCategories}</p>
          <nav aria-label={t.allCategories}>
            <ul>
              {CATEGORIES.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/category/${c.id}`}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between rounded-xl px-2 py-3 text-[15px] font-medium hover:bg-paper-2"
                  >
                    {c.name[lang]} <ChevronRight size={18} className="text-ink-3" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
            <Link href="/account" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-xl px-2 py-2.5 hover:bg-paper-2"><UserIcon size={18} /> {t.account}</Link>
            <Link href="/account/orders" onClick={() => setMenuOpen(false)} className="block rounded-xl px-2 py-2.5 hover:bg-paper-2">{t.footerTrack}</Link>
            <a href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`} className="flex items-center gap-2 rounded-xl px-2 py-2.5 hover:bg-paper-2"><PhoneIcon size={18} /> {SUPPORT_PHONE}</a>
          </div>
        </div>
      </Overlay>
    </>
  );
}

function CategoryNav() {
  const { t, lang } = useStore();
  return (
    <nav aria-label={t.allCategories} className="border-t border-line/70">
      <ul className="no-scrollbar mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-3 py-0.5 text-sm sm:px-5">
        <li>
          <a href="#deals" className="flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-rose-50 px-3.5 font-semibold text-rose-700 hover:bg-rose">
            <BoltIcon size={15} /> {t.dailyDeals}
          </a>
        </li>
        {CATEGORIES.map((c) => (
          <li key={c.id}>
            <Link href={`/category/${c.id}`} className="flex min-h-11 min-w-11 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3 font-medium text-ink-2 hover:bg-paper-2 hover:text-ink">
              {c.name[lang]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
