"use client";

import Link from "next/link";
import { useState } from "react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { SUPPORT_PHONE } from "@/components/layout/Header";
import { useStore } from "@/components/providers/StoreProvider";
import { AlertIcon, CheckIcon, ClockIcon, PhoneIcon, PinIcon } from "@/components/ui/icons";
import { DISTRICTS, FREE_DELIVERY_THRESHOLD } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { INFO_PAGES } from "@/lib/pages";

export function InfoPage({ pageKey }: { pageKey: string }) {
  const { lang, tx } = useStore();
  const page = INFO_PAGES[pageKey];
  const isHelp = pageKey.startsWith("help/");
  const helpLinks = Object.entries(INFO_PAGES).filter(([k]) => k.startsWith("help/"));

  return (
    <div className="mx-auto max-w-5xl px-4 pt-5 sm:px-6 sm:pt-8">
      <Breadcrumbs items={[...(isHelp ? [{ label: tx("დახმარება", "Help") }] : []), { label: page.title[lang] }]} />
      <div className={`mt-4 grid gap-8 ${isHelp ? "lg:grid-cols-[220px_1fr]" : ""}`}>
        {isHelp && (
          <nav aria-label={tx("დახმარება", "Help")} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:block lg:space-y-1 lg:px-0">
            {helpLinks.map(([k, p]) => (
              <Link key={k} href={`/${k}`} aria-current={k === pageKey ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold lg:flex lg:rounded-xl ${k === pageKey ? "bg-ink text-white" : "bg-card text-ink hover:bg-paper-2"}`}>
                {p.title[lang]}
              </Link>
            ))}
          </nav>
        )}
        <article className="min-w-0">
          <h1 className="font-display text-[26px] font-bold tracking-tight sm:text-4xl">{page.title[lang]}</h1>
          <p className="mt-3 max-w-prose text-lg leading-relaxed text-ink-2">{page.intro[lang]}</p>
          {page.demoNote && <p className="mt-3 inline-flex rounded-full bg-ochre-50 px-3 py-1 text-xs font-semibold text-ochre-700">{tx("სადემონსტრაციო ტექსტი და პირობები", "Demo text and terms")}</p>}

          {page.widget === "districts" && (
            <div className="mt-6 overflow-x-auto rounded-[20px] border border-line bg-card">
              <table className="w-full min-w-[420px] text-left text-sm">
                <caption className="sr-only">{tx("მიტანის საფასური და დრო უბნების მიხედვით", "Delivery fee and time by district")}</caption>
                <thead className="bg-paper-2 text-ink-2">
                  <tr><th scope="col" className="px-4 py-3 font-semibold">{tx("უბანი", "District")}</th><th scope="col" className="px-4 py-3 font-semibold">{tx("მიტანის დრო", "Delivery window")}</th><th scope="col" className="px-4 py-3 text-right font-semibold">{tx("საფასური", "Fee")}</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {DISTRICTS.map((d) => (
                    <tr key={d.id}>
                      <th scope="row" className="px-4 py-3 font-semibold text-ink">{d.name[lang]}</th>
                      <td className={`px-4 py-3 ${d.sameDay ? "text-leaf" : "text-ink-2"}`}>{d.window[lang]}</td>
                      <td className="px-4 py-3 text-right">{formatPrice(d.fee, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="border-t border-line px-4 py-3 text-xs text-ink-3">{tx(`${formatPrice(FREE_DELIVERY_THRESHOLD, lang)}-ზე მეტ შეკვეთაზე მიტანა უფასოა.`, `Free delivery on orders over ${formatPrice(FREE_DELIVERY_THRESHOLD, lang)}.`)}</p>
            </div>
          )}

          {page.widget === "contact" && <ContactBlock />}
          {page.widget === "seller" && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-sky-50 p-5">
              <p className="min-w-0 flex-1 basis-60 text-ink-2">{tx("უკვე ყიდი მარკეტზე? შეკვეთები, მარაგი და გადახდები გამყიდველის დაფაზეა.", "Already selling with us? Orders, stock and payouts are on your seller board.")}</p>
              <Link href="/store" className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-2">{tx("გამყიდველის დაფა", "Open seller board")}</Link>
            </div>
          )}

          <div className="mt-6 max-w-prose space-y-6">
            {page.blocks.map((b, i) => (
              <section key={i}>
                {b.h && <h2 className="font-display text-xl font-bold">{b.h[lang]}</h2>}
                {b.p && <p className="mt-2 leading-relaxed text-ink-2">{b.p[lang]}</p>}
                {b.list && (
                  <ul className="mt-2 space-y-2">
                    {b.list.map((li, j) => (
                      <li key={j} className="flex gap-2 leading-relaxed text-ink-2"><CheckIcon size={18} className="mt-0.5 shrink-0 text-leaf" /> {li[lang]}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}

function ContactBlock() {
  const { tx, profile } = useStore();
  const [form, setForm] = useState({ name: profile.name, contact: profile.phone || profile.email, message: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [errors, setErrors] = useState<{ name?: string; contact?: string; message?: string }>({});
  const input = "w-full rounded-2xl border border-line bg-card px-4 text-[15px] text-ink placeholder:text-ink-3 focus:border-azul focus:outline-none aria-[invalid=true]:border-carmine";

  function send(e: React.FormEvent) {
    e.preventDefault();
    const err: typeof errors = {};
    if (form.name.trim().length < 2) err.name = tx("შეიყვანე სახელი", "Enter your name");
    if (form.contact.trim().length < 6) err.contact = tx("შეიყვანე ტელეფონი ან ელ-ფოსტა", "Enter a phone number or email");
    if (form.message.trim().length < 10) err.message = tx("დაწერე ცოტა მეტი (მინ. 10 სიმბოლო)", "Write a bit more (at least 10 characters)");
    setErrors(err);
    if (Object.keys(err).length) return;
    setState("sending");
    window.setTimeout(() => setState("sent"), 700);
  }

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-[1fr_1.3fr]">
      <ul className="space-y-3 rounded-[20px] bg-paper-2 p-5 text-sm">
        <li className="flex items-center gap-3"><PhoneIcon size={18} className="text-azul" /><a href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`} className="inline-flex min-h-11 items-center font-semibold hover:underline">{SUPPORT_PHONE}</a></li>
        <li className="flex items-center gap-3"><PinIcon size={18} className="text-azul" />{tx("თბილისი, ჭავჭავაძის გამზ. 37 (დემო)", "37 Chavchavadze Ave, Tbilisi (demo)")}</li>
        <li className="flex items-center gap-3"><ClockIcon size={18} className="text-azul" />{tx("ყოველდღე 09:00–22:00", "Daily 09:00–22:00")}</li>
      </ul>
      {state === "sent" ? (
        <div role="status" className="flex items-start gap-3 rounded-[20px] bg-mint-50 p-5 text-sm text-leaf">
          <CheckIcon size={20} className="shrink-0" /> {tx("შეტყობინება გაიგზავნა (დემო). ვუპასუხებთ 1 საათში.", "Message sent (demo). We'll reply within an hour.")}
        </div>
      ) : (
        <form noValidate onSubmit={send} className="space-y-3 rounded-[20px] border border-line bg-card p-5">
          {(["name", "contact"] as const).map((k) => (
            <div key={k}>
              <label htmlFor={`cf-${k}`} className="mb-1.5 block text-sm font-semibold">{k === "name" ? tx("სახელი", "Name") : tx("ტელეფონი ან ელ-ფოსტა", "Phone or email")}</label>
              <input id={`cf-${k}`} value={form[k]} aria-invalid={Boolean(errors[k])} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className={`${input} h-12`} />
              {errors[k] && <p className="mt-1 flex items-center gap-1 text-xs text-carmine"><AlertIcon size={14} /> {errors[k]}</p>}
            </div>
          ))}
          <div>
            <label htmlFor="cf-message" className="mb-1.5 block text-sm font-semibold">{tx("შეტყობინება", "Message")}</label>
            <textarea id="cf-message" rows={4} value={form.message} aria-invalid={Boolean(errors.message)} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder={tx("მაგ. შეკვეთის ნომერი და შეკითხვა", "E.g. your order number and question")} className={`${input} py-3`} />
            {errors.message && <p className="mt-1 flex items-center gap-1 text-xs text-carmine"><AlertIcon size={14} /> {errors.message}</p>}
          </div>
          <button type="submit" disabled={state === "sending"} className="min-h-12 rounded-full bg-buy px-6 font-semibold text-night hover:bg-buy-600 disabled:opacity-70">{state === "sending" ? tx("იგზავნება…", "Sending…") : tx("გაგზავნა", "Send message")}</button>
        </form>
      )}
    </div>
  );
}
