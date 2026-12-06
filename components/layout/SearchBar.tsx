"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductImage } from "@/components/product/ProductImage";
import { ArrowRight, CloseIcon, SearchIcon } from "@/components/ui/icons";
import { formatPrice } from "@/lib/format";
import { POPULAR_SEARCHES } from "@/lib/i18n";
import { searchProducts } from "@/lib/products";

export function SearchBar({ className = "", autoFocus, flush = false }: { className?: string; autoFocus?: boolean; /** Borderless, for use inside the header's search band. */ flush?: boolean }) {
  const { lang, t, openQuickView } = useStore();
  const router = useRouter();
  const id = useId();
  const listId = `${id}-list`;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => searchProducts(query, 6), [query]);
  const showPopular = open && !query.trim();
  const showResults = open && query.trim().length > 0;

  // Options shown in the list, in keyboard order.
  const options = showPopular ? POPULAR_SEARCHES[lang].map((q) => ({ kind: "term" as const, q })) : results.map((p) => ({ kind: "product" as const, p }));

  useEffect(() => setActive(-1), [query, open]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  function submit(q = query) {
    const term = q.trim();
    if (!term) {
      inputRef.current?.focus();
      return;
    }
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(term)}`);
  }

  function choose(index: number) {
    const opt = options[index];
    if (!opt) return submit();
    if (opt.kind === "term") {
      setQuery(opt.q);
      submit(opt.q);
    } else {
      setOpen(false);
      openQuickView(opt.p.id);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (options.length ? (a + 1) % options.length : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (options.length ? (a <= 0 ? options.length - 1 : a - 1) : -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0) choose(active);
      else submit();
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
      } else if (query) {
        setQuery("");
      }
    }
  }

  const expanded = showPopular || showResults;

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className={flush
          ? "flex h-11 items-center overflow-hidden rounded-lg bg-card focus-within:ring-[3px] border border-plum/15 focus-within:ring-pom/30"
          : "flex h-12 items-center overflow-hidden rounded-full border-[1.5px] border-ink/80 bg-card transition focus-within:border-azul focus-within:shadow-[0_0_0_4px_rgb(43_87_136/0.14)]"}
      >
        <label htmlFor={`${id}-input`} className="sr-only">
          {t.searchLabel}
        </label>
        {!flush && <SearchIcon className="ml-4 shrink-0 text-ink-3" />}
        <input
          ref={inputRef}
          id={`${id}-input`}
          type="search"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
          autoComplete="off"
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={t.searchPlaceholder}
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-[15px] text-ink placeholder:text-ink-3 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="grid h-9 w-9 place-items-center rounded-full text-ink-3 hover:text-ink"
            aria-label={lang === "ka" ? "გასუფთავება" : "Clear"}
          >
            <CloseIcon size={18} />
          </button>
        )}
        {flush ? (
          <button type="submit" aria-label={t.searchButton} className="grid h-full w-12 shrink-0 place-items-center bg-butter text-plum hover:bg-butter-600">
            <SearchIcon />
          </button>
        ) : (
          <button type="submit" className="m-1 hidden h-10 rounded-full bg-buy px-5 text-sm font-semibold text-night hover:bg-buy-600 sm:block">
            {t.searchButton}
          </button>
        )}
      </form>

      {expanded && (
        <div className="absolute inset-x-0 top-[calc(100%+8px)] z-40 overflow-hidden rounded-2xl border border-line bg-card shadow-pop animate-fade-up">
          {showPopular && (
            <div className="p-4">
              <p className="mb-2.5 text-xs font-semibold text-ink-3">{t.searchPopular}</p>
              <ul id={listId} role="listbox" aria-label={t.searchPopular} className="flex flex-wrap gap-2">
                {POPULAR_SEARCHES[lang].map((q, i) => (
                  <li
                    key={q}
                    id={`${id}-opt-${i}`}
                    role="option"
                    aria-selected={active === i}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(i)}
                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition ${
                      active === i ? "border-azul bg-rose-50 text-azul" : "border-line text-ink-2 hover:border-ink-3"
                    }`}
                  >
                    {q}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {showResults &&
            (results.length === 0 ? (
              <div id={listId} role="listbox" aria-label={t.searchNoResults} className="px-5 py-6 text-center">
                <p className="font-semibold text-ink">{t.searchNoResults}</p>
                <p className="mt-1 text-sm text-ink-3">{t.searchTryAnother}</p>
              </div>
            ) : (
              <>
                <ul id={listId} role="listbox" aria-label={t.searchLabel} className="max-h-[60vh] overflow-y-auto py-1.5">
                  {results.map((p, i) => (
                    <li
                      key={p.id}
                      id={`${id}-opt-${i}`}
                      role="option"
                      aria-selected={active === i}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => choose(i)}
                      className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 ${active === i ? "bg-paper-2" : ""}`}
                    >
                      <ProductImage src={p.image} alt="" sizes="48px" className="h-12 w-12 shrink-0 rounded-lg" fallbackLabel=" " />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{p.name[lang]}</p>
                        <p className="text-xs text-ink-3">{p.brand}</p>
                      </div>
                      <span className={`text-sm font-bold ${p.oldPrice ? "text-carmine" : "text-ink"}`}>{formatPrice(p.price, lang)}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => submit()}
                  className="flex w-full items-center justify-between border-t border-line px-4 py-3 text-sm font-semibold text-azul hover:bg-rose-50"
                >
                  {t.searchSeeAll} „{query.trim()}“ <ArrowRight size={16} />
                </button>
              </>
            ))}
        </div>
      )}
    </div>
  );
}
