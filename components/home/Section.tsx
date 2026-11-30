"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, StarIcon } from "@/components/ui/icons";

type Props = {
  id?: string;
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  /** Extra controls beside the subtitle, e.g. the deals countdown. */
  aside?: ReactNode;
  /** Shows the "ratings are demo data" note under the heading. */
  demoNote?: string;
  children: ReactNode;
  className?: string;
};

export function Section({ id, title, subtitle, href, linkLabel, aside, demoNote, children, className = "" }: Props) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section id={id} aria-labelledby={headingId} className={`mx-auto mt-10 max-w-7xl scroll-mt-40 px-4 sm:mt-16 sm:px-6 ${className}`}>
      <div className="mb-5">
        {/* Heading row: title left, "view all" right, on every width */}
        <div className="flex items-start justify-between gap-4">
          <h2 id={headingId} className="min-w-0 font-display text-[22px] font-bold leading-tight tracking-tight text-ink sm:text-[28px]">
            {title}
          </h2>
          {href && linkLabel && (
            <Link
              href={href}
              className="group -my-2 inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-azul hover:underline"
            >
              {linkLabel}
              <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
        {(subtitle || aside) && (
          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            {subtitle && <p className="text-sm text-ink-3 sm:text-base">{subtitle}</p>}
            {aside}
          </div>
        )}
        {demoNote && (
          <p className="mt-1.5 flex items-center gap-1 text-xs text-ink-3">
            <StarIcon size={12} className="text-star" /> {demoNote}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}
