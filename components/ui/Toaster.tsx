"use client";

import { useStore } from "@/components/providers/StoreProvider";
import { CheckIcon, CloseIcon } from "./icons";

export function Toaster() {
  const { toasts, dismissToast, t } = useStore();
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-start sm:px-6"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-white shadow-pop animate-fade-up"
        >
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-leaf">
            <CheckIcon size={14} />
          </span>
          <span className="flex-1">{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              className="font-semibold text-star hover:underline"
              onClick={() => {
                toast.onAction?.();
                dismissToast(toast.id);
              }}
            >
              {toast.actionLabel}
            </button>
          )}
          <button type="button" onClick={() => dismissToast(toast.id)} className="text-white/70 hover:text-white" aria-label={t.close}>
            <CloseIcon size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
