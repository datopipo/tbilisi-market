"use client";

import { useStore } from "@/components/providers/StoreProvider";
import type { Lang } from "@/lib/types";

const OPTIONS: { id: Lang; label: string; full: string }[] = [
  { id: "ka", label: "ქარ", full: "ქართული" },
  { id: "en", label: "EN", full: "English" },
];

export function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, setLang, t } = useStore();
  return (
    <div role="radiogroup" aria-label={t.language} className={`rounded-full border border-line bg-card p-0.5 ${className || "inline-flex"}`}>
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={lang === o.id}
          aria-label={o.full}
          lang={o.id}
          onClick={() => setLang(o.id)}
          className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${lang === o.id ? "bg-ink text-white" : "text-ink-2 hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
