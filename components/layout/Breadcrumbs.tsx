"use client";

import Link from "next/link";
import { useStore } from "@/components/providers/StoreProvider";
import { ChevronRight } from "@/components/ui/icons";

export type Crumb = { label: string; href?: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const { t, tx } = useStore();
  const all: Crumb[] = [{ label: t.home, href: "/" }, ...items];
  return (
    <nav aria-label={tx("ნავიგაციის ბილიკი", "Breadcrumb")} className="text-sm text-ink-3">
      <ol className="-my-2 flex flex-wrap items-center gap-x-1">
        {all.map((c, i) => {
          const last = i === all.length - 1;
          return (
            <li key={i} className="flex min-w-0 items-center gap-1">
              {c.href && !last ? (
                <Link href={c.href} className="inline-flex min-h-11 items-center hover:text-azul hover:underline">{c.label}</Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={last ? "truncate text-ink-2" : ""}>{c.label}</span>
              )}
              {!last && <ChevronRight size={14} className="shrink-0" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
