"use client";

import Link from "next/link";
import { SearchBar } from "@/components/layout/SearchBar";
import { useStore } from "@/components/providers/StoreProvider";

export function NotFoundView() {
  const { tx } = useStore();
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center sm:py-24">
      <div className="flex items-end gap-2" aria-hidden="true">
        <span className="h-16 w-10 rounded-t-full bg-rose" />
        <span className="h-24 w-10 rounded-t-full bg-sky" />
        <span className="h-12 w-10 rounded-t-full bg-ochre" />
      </div>
      <h1 className="mt-6 font-display text-3xl font-bold">{tx("გვერდი ვერ მოიძებნა", "Page not found")}</h1>
      <p className="mt-3 text-ink-2">{tx("ბმული შეიძლება შეიცვალა ან წაიშალა. მოძებნე პროდუქტი ან დაბრუნდი მთავარზე.", "The link may have changed or been removed. Search for a product or go back home.")}</p>
      <SearchBar className="mt-6 w-full" />
      <Link href="/" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-buy px-6 font-semibold text-night hover:bg-buy-600">{tx("მთავარ გვერდზე", "Back to homepage")}</Link>
    </div>
  );
}
