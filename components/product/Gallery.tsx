"use client";

import { useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { ChevronLeft, ChevronRight } from "@/components/ui/icons";
import { ProductImage } from "./ProductImage";

/** Product photos: main image with arrow keys / buttons and a thumbnail strip. */
export function Gallery({ images, alt, fallbackLabel, large }: { images: string[]; alt: string; fallbackLabel: string; large?: boolean }) {
  const { tx } = useStore();
  const [i, setI] = useState(0);
  const go = (n: number) => setI((n + images.length) % images.length);
  const many = images.length > 1;

  return (
    <div
      onKeyDown={(e) => {
        if (!many) return;
        if (e.key === "ArrowRight") { e.preventDefault(); go(i + 1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); }
      }}
    >
      <div className="relative">
        <ProductImage
          src={images[i]}
          alt={many ? `${alt} — ${tx("ფოტო", "photo")} ${i + 1}/${images.length}` : alt}
          fallbackLabel={fallbackLabel}
          sizes={large ? "(min-width: 1024px) 560px, 100vw" : "(min-width: 768px) 460px, 100vw"}
          priority
          className="aspect-square rounded-[20px]"
        />
        {many && (
          <>
            <button type="button" onClick={() => go(i - 1)} aria-label={tx("წინა ფოტო", "Previous photo")} className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white">
              <ChevronLeft />
            </button>
            <button type="button" onClick={() => go(i + 1)} aria-label={tx("შემდეგი ფოტო", "Next photo")} className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white">
              <ChevronRight />
            </button>
          </>
        )}
      </div>
      {many && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto" role="tablist" aria-label={tx("ფოტოები", "Photos")}>
          {images.map((src, n) => (
            <button
              key={src + n}
              type="button"
              role="tab"
              aria-selected={n === i}
              aria-label={`${tx("ფოტო", "Photo")} ${n + 1}`}
              onClick={() => setI(n)}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 ${n === i ? "border-ink" : "border-transparent opacity-80 hover:opacity-100"}`}
            >
              <ProductImage src={src} alt="" fallbackLabel=" " sizes="64px" className="h-full w-full" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
