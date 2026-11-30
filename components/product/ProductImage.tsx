"use client";

import Image from "next/image";
import { useState } from "react";

type Props = {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Short label shown if the photo cannot load. */
  fallbackLabel?: string;
  /** Extra classes for the <img> itself (e.g. hover zoom). */
  imgClassName?: string;
};

/**
 * Responsive product photo with a branded placeholder while loading and if the
 * remote image fails, so a broken URL never shows a broken-image icon.
 */
export function ProductImage({ src, alt, sizes, priority, className = "", fallbackLabel, imgClassName = "" }: Props) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  return (
    <div className={`${/\b(absolute|fixed)\b/.test(className) ? "" : "relative"} overflow-hidden bg-paper-2 ${className}`}>
      {status === "loading" && <div className="skeleton absolute inset-0" aria-hidden="true" />}
      {status === "error" ? (
        <div
          className="absolute inset-0 grid place-items-center bg-gradient-to-br from-paper-2 to-rose-50 p-4 text-center"
          {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
        >
          <span className="line-clamp-2 font-display text-sm font-semibold text-ink-3 [overflow-wrap:anywhere]">{fallbackLabel ?? alt}</span>
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          onLoad={() => setStatus("ready")}
          onError={() => setStatus("error")}
          className={`object-cover transition duration-500 ${imgClassName} ${status === "ready" ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </div>
  );
}
