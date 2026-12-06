"use client";

import Link from "next/link";
import { useStore } from "@/components/providers/StoreProvider";
import { ArrowRight, SparkIcon } from "@/components/ui/icons";

export function ComingSoon() {
  const { t } = useStore();
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center sm:py-28">
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-rose-50 text-azul">
        <SparkIcon size={30} />
      </span>
      <h1 className="mt-5 font-display text-3xl font-semibold">{t.comingTitle}</h1>
      <p className="mt-3 text-ink-2">{t.comingText}</p>
      <Link href="/" className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-buy px-6 font-semibold text-night hover:bg-buy-600">
        {t.backHome} <ArrowRight size={18} />
      </Link>
    </div>
  );
}
