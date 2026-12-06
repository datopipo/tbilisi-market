"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { StarIcon } from "@/components/ui/icons";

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
  /** "plum" sets the section as a dark plum band with cream type. */
  tone?: "default" | "plum";
};

export function Section({ id, title, subtitle, href, linkLabel, aside, demoNote, children, className = "", tone = "default" }: Props) {
  const headingId = id ? `${id}-title` : undefined;
  const plum = tone === "plum";
  return (
    <section id={id} aria-labelledby={headingId} className={`mx-auto mt-10 max-w-7xl scroll-mt-28 px-4 sm:mt-16 sm:px-6 ${plum ? "band rounded-[28px] bg-plum py-8 sm:px-10 sm:py-12" : ""} ${className}`}>
      <div className="mb-5">
        {/* Heading row: title left, "view all" right, on every width */}
        <div className={`flex items-start justify-between gap-4 ${plum ? "lg:flex-col lg:gap-2" : ""}`}>
          <h2 id={headingId} className={`min-w-0 font-display text-[22px] font-bold leading-tight tracking-tight sm:text-[28px] ${plum ? "text-paper" : "text-plum"}`}>
            {title}
          </h2>
          {href && linkLabel && (
            <Link
              href={href}
              className={`-my-2 inline-flex min-h-11 shrink-0 items-center whitespace-nowrap text-sm font-semibold underline decoration-1 underline-offset-4 hover:decoration-2 ${plum ? "text-butter" : "text-plum"}`}
            >
              {linkLabel}
            </Link>
          )}
        </div>
        {(subtitle || aside) && (
          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            {subtitle && <p className={`text-sm sm:text-base ${plum ? "text-paper/75" : "text-ink-3"}`}>{subtitle}</p>}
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
