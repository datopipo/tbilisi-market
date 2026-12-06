"use client";

import { useEffect, useRef, type ReactNode } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type Props = {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
  /** "drawer-right" slides from the right; "modal" is centred (bottom sheet on mobile); "dialog" is a small centred box, e.g. sign in. */
  variant?: "drawer-right" | "drawer-left" | "modal" | "sheet" | "dialog";
};

/** Accessible dialog: focus trap, Escape to close, scroll lock, focus restore. */
export function Overlay({ open, onClose, labelledBy, children, variant = "modal" }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel)?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const panelClass =
    variant === "drawer-right"
      ? "absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-paper shadow-pop animate-slide-in"
      : variant === "drawer-left"
        ? "absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-paper shadow-pop animate-fade-up"
        : variant === "dialog"
          ? "absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-y-auto rounded-t-3xl bg-paper shadow-pop animate-fade-up sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(440px,92vw)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl"
        : variant === "sheet"
          ? "absolute inset-x-0 bottom-0 mx-auto max-h-[92dvh] max-w-md overflow-y-auto rounded-t-3xl bg-paper shadow-pop animate-fade-up"
          : "absolute inset-x-0 bottom-0 max-h-[92vh] overflow-y-auto rounded-t-3xl bg-paper shadow-pop animate-fade-up md:inset-auto md:left-1/2 md:top-1/2 md:w-[min(960px,92vw)] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl";

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1} className={panelClass}>
        {children}
      </div>
    </div>
  );
}
