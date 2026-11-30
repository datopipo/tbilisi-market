"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { STATUS_LABEL, type OrderStatus } from "@/lib/marketplace";

export function PageHeader({ title, intro, action }: { title: string; intro?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-2xl">
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {intro && <p className="mt-2 text-ink-2">{intro}</p>}
      </div>
      {action}
    </div>
  );
}

const TONE: Record<OrderStatus, string> = {
  out_of_stock: "bg-rose-50 text-carmine",
  new: "bg-ochre-50 text-ochre-700",
  confirmed: "bg-sky-50 text-azul",
  packed: "bg-sky-50 text-azul",
  courier: "bg-sky-50 text-azul",
  delivered: "bg-mint-50 text-leaf",
  cancelled: "bg-rose-50 text-rose-700",
  returned: "bg-rose-50 text-rose-700",
};

export function StatusPill({ status }: { status: OrderStatus }) {
  const { lang } = useStore();
  return <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium ${TONE[status]}`}>{STATUS_LABEL[status][lang]}</span>;
}

export function Stat({ label, value, note, tone = "sky", href }: { label: string; value: string; note?: string; tone?: "sky" | "mint" | "ochre" | "rose"; href?: string }) {
  const bg = { sky: "bg-sky-50", mint: "bg-mint-50", ochre: "bg-ochre-50", rose: "bg-rose-50" }[tone];
  const body = (
    <>
      <span className="block text-sm text-ink-2">{label}</span>
      <strong className="mt-2 block break-words font-display text-2xl font-semibold tracking-tight sm:text-[28px]">{value}</strong>
      {note && <span className="mt-1 block text-xs text-ink-3">{note}</span>}
    </>
  );
  const cls = `block min-w-0 rounded-2xl p-4 sm:p-5 ${bg}`;
  return href ? <Link href={href} className={`${cls} transition hover:-translate-y-0.5`}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function Panel({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-line bg-card p-4 shadow-card sm:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-lg font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line px-4 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-sm text-sm text-ink-3">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const btnPrimary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition hover:bg-ink-2 disabled:opacity-50";
export const btnSecondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink transition hover:border-ink-3 disabled:opacity-50";
export const input = "min-h-11 w-full min-w-0 rounded-xl border border-line bg-card px-3 text-base text-ink placeholder:text-ink-3 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20 sm:text-sm";

export function timeAgo(t: number, now: number, lang: "ka" | "en") {
  const m = Math.max(0, Math.round((now - t) / 60000));
  if (m < 1) return lang === "ka" ? "ახლახან" : "just now";
  if (m < 60) return lang === "ka" ? `${m} წთ წინ` : `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return lang === "ka" ? `${h} სთ წინ` : `${h} h ago`;
  const d = Math.round(h / 24);
  return lang === "ka" ? `${d} დღის წინ` : `${d} ${d === 1 ? "day" : "days"} ago`;
}

const KA_MONTHS = ["იან", "თებ", "მარ", "აპრ", "მაი", "ივნ", "ივლ", "აგვ", "სექ", "ოქტ", "ნოე", "დეკ"];
/** Date in Tbilisi time, e.g. "28 ნოე" / "28 Nov". */
export function shortDate(t: number, lang: "ka" | "en") {
  const d = new Date(t + 4 * 3600_000);
  if (lang === "ka") return `${d.getUTCDate()} ${KA_MONTHS[d.getUTCMonth()]}`;
  return d.toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });
}
export function clock(t: number) {
  const d = new Date(t + 4 * 3600_000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}
