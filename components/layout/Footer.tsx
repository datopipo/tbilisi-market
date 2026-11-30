"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { AlertIcon, CheckIcon, LogoMark, PhoneIcon, PinIcon, ClockIcon } from "@/components/ui/icons";
import { Wordmark } from "@/components/ui/Wordmark";
import { CATEGORIES } from "@/lib/categories";
import { SUPPORT_PHONE } from "./Header";

function Newsletter() {
  const { t } = useStore();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setState("error");
      return;
    }
    setState("loading");
    await new Promise((r) => setTimeout(r, 700)); // mock request
    setState("success");
    setEmail("");
  }

  return (
    <section aria-labelledby="newsletter-title" className="relative overflow-hidden rounded-[28px] bg-rose px-6 py-8 text-ink sm:px-10 sm:py-10">
      <div className="grid min-w-0 grid-cols-1 items-center gap-6 lg:grid-cols-2">
        <div className="min-w-0">
          <h2 id="newsletter-title" className="font-display text-[22px] font-bold leading-tight sm:text-3xl">{t.newsletterTitle}</h2>
          <p className="mt-2 text-ink-2">{t.newsletterText}</p>
        </div>
        <form onSubmit={onSubmit} noValidate className="w-full min-w-0">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="newsletter-email" className="sr-only">{t.emailLabel}</label>
            <input
              id="newsletter-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (state !== "idle" && state !== "loading") setState("idle");
              }}
              placeholder={t.emailPlaceholder}
              aria-invalid={state === "error"}
              aria-describedby="newsletter-msg"
              className="h-12 w-full min-w-0 rounded-full sm:flex-1 border-2 border-transparent bg-white px-5 text-ink placeholder:text-ink-3 focus:border-azul focus:outline-none"
            />
            <button
              type="submit"
              disabled={state === "loading"}
              className="h-12 rounded-full bg-ink px-7 font-semibold text-white transition hover:bg-azul disabled:opacity-70"
            >
              {state === "loading" ? "…" : t.subscribe}
            </button>
          </div>
          <p id="newsletter-msg" role="status" aria-live="polite" className="mt-2 min-h-5 text-sm">
            {state === "error" && <span className="flex items-center gap-1.5 text-carmine"><AlertIcon size={16} /> {t.emailInvalid}</span>}
            {state === "success" && <span className="flex items-center gap-1.5 text-leaf"><CheckIcon size={16} /> {t.subscribed}</span>}
          </p>
        </form>
      </div>
    </section>
  );
}

export function Footer() {
  const { t, lang } = useStore();
  const year = new Date().getFullYear();

  const help = [
    { href: "/help/delivery", label: t.footerDeliveryInfo },
    { href: "/help/returns", label: t.footerReturns },
    { href: "/help/payment", label: t.footerPayment },
    { href: "/account/orders", label: t.footerTrack },
    { href: "/help/contact", label: t.footerContact },
  ];
  const company = [
    { href: "/about", label: t.footerAboutUs },
    { href: "/careers", label: t.footerCareers },
    { href: "/sell", label: t.footerSellers },
    { href: "/privacy", label: t.footerPrivacy },
    { href: "/terms", label: t.footerTerms },
  ];

  return (
    <footer className="mt-16 border-t border-line bg-paper-2/60">
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <Newsletter />
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-flex min-h-11 items-center gap-0" aria-label={t.brand}>
              <LogoMark size={46} />
              <Wordmark height={37} />
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-2">{t.footerAbout}</p>
            <ul className="mt-3 space-y-1 text-sm text-ink-2">
              <li className="flex items-center gap-2"><PhoneIcon size={16} className="text-azul" /><a href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`} className="inline-flex min-h-11 items-center hover:text-ink">{SUPPORT_PHONE}</a></li>
              <li className="flex items-center gap-2"><PinIcon size={16} className="text-azul" />{t.footerAddress}</li>
              <li className="flex items-center gap-2"><ClockIcon size={16} className="text-azul" />{t.footerHours}</li>
            </ul>
          </div>
          <FooterCol title={t.footerShop} links={CATEGORIES.map((c) => ({ href: `/category/${c.id}`, label: c.name[lang] }))} />
          <FooterCol title={t.footerHelp} links={help} />
          <FooterCol title={t.footerCompany} links={company} />
        </div>
        <div className="flex flex-col gap-3 border-t border-line py-6 text-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {t.brand}. {t.footerRights}</p>
          <p>{t.footerDemoNote}</p>
          <div className="flex items-center gap-2" aria-label={t.footerPayment}>
            {["VISA", "Mastercard", "Apple Pay", lang === "ka" ? "ნაღდი" : "Cash"].map((m) => (
              <span key={m} className="rounded-md border border-line bg-card px-2 py-1 text-[10px] font-bold text-ink-2">{m}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <nav aria-label={title}>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <ul className="mt-2 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="inline-flex min-h-11 min-w-11 items-center text-ink-2 hover:text-azul">{l.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
