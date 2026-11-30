"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { CheckIcon, ChevronDown, ClockIcon, PinIcon } from "@/components/ui/icons";
import { DISTRICTS } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";

type Props = { variant?: "header" | "inline" | "bar"; className?: string };

/** Popover listbox to pick a Tbilisi delivery district. Persisted via the store. */
export function DistrictSelector({ variant = "header", className = "" }: Props) {
  const { district, setDistrictId, lang, t } = useStore();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const id = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setActive(Math.max(0, DISTRICTS.findIndex((d) => d.id === district.id)));
    requestAnimationFrame(() => listRef.current?.focus());
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open, district.id]);

  useEffect(() => {
    if (open) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function select(i: number) {
    setDistrictId(DISTRICTS[i].id);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onListKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % DISTRICTS.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + DISTRICTS.length) % DISTRICTS.length); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(DISTRICTS.length - 1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(active); }
    else if (e.key === "Escape" || e.key === "Tab") { setOpen(false); if (e.key === "Escape") buttonRef.current?.focus(); }
  }

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={() => setOpen((o) => !o)}
        className={
          variant === "header"
            ? "flex items-center gap-2 rounded-xl px-2 py-1.5 text-left hover:bg-paper-2"
            : variant === "bar"
              ? "flex min-h-11 w-full items-center gap-2 rounded-xl px-1 text-left text-sm hover:bg-paper-2"
              : "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3.5 text-sm font-semibold hover:border-ink"
        }
      >
        <PinIcon size={variant === "header" ? 20 : 16} className="shrink-0 text-azul" />
        {variant === "bar" ? (
          <span className="flex min-w-0 flex-1 items-center gap-1.5">
            <span className="shrink-0 text-ink-3">{t.deliverTo}:</span>
            <span className="shrink-0 font-semibold text-ink">{district.name[lang]}</span>
            <span className="truncate text-leaf">· {lang==="ka"?"თბილისი":"Tbilisi"}</span>
            <ChevronDown size={14} className="ml-auto shrink-0 text-ink-3" />
          </span>
        ) : variant === "header" ? (
          <span className="leading-tight">
            <span className="block text-[11px] text-ink-3">{t.deliverTo}</span>
            <span className="flex items-center gap-1 text-sm font-semibold text-ink">
              {district.name[lang]} <ChevronDown size={14} />
            </span>
          </span>
        ) : (
          <>
            {district.name[lang]} <ChevronDown size={14} />
          </>
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-[calc(100%+8px)] z-40 w-[min(340px,90vw)] rounded-2xl border border-line bg-card p-2 shadow-pop animate-fade-up">
          <p id={`${id}-label`} className="px-3 pb-1 pt-2 text-sm font-semibold text-ink">{t.chooseDistrict}</p>
          <p className="px-3 pb-2 text-xs text-ink-3">{t.districtHint}</p>
          <ul
            ref={listRef}
            id={`${id}-list`}
            role="listbox"
            tabIndex={0}
            aria-labelledby={`${id}-label`}
            aria-activedescendant={`${id}-opt-${active}`}
            onKeyDown={onListKey}
            className="max-h-80 overflow-y-auto focus:outline-none"
          >
            {DISTRICTS.map((d, i) => {
              const selected = d.id === district.id;
              return (
                <li
                  key={d.id}
                  id={`${id}-opt-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={selected}
                  onClick={() => select(i)}
                  onMouseEnter={() => setActive(i)}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${active === i ? "bg-paper-2" : ""}`}
                >
                  <span className="flex-1">
                    <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                      {d.name[lang]}
                    </span>
                  </span>
                  <span className="w-4 text-azul">{selected && <CheckIcon size={16} />}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
