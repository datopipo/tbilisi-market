"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { ClockIcon } from "@/components/ui/icons";
import { ProductRail } from "./ProductRail";
import { inStock } from "./ProductSections";
import { Section } from "./Section";
import { useProducts } from "./useProducts";

const TBILISI_OFFSET_HOURS = 4; // Georgia is UTC+4 all year

/** Milliseconds until the next midnight in Tbilisi. */
function msUntilTbilisiMidnight(now = Date.now()) {
  const local = now + TBILISI_OFFSET_HOURS * 3600_000;
  const dayMs = 86_400_000;
  return dayMs - (local % dayMs);
}

function Countdown() {
  const { t } = useStore();
  const [ms, setMs] = useState<number | null>(null);

  useEffect(() => {
    setMs(msUntilTbilisiMidnight());
    const id = window.setInterval(() => setMs(msUntilTbilisiMidnight()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const parts =
    ms === null
      ? ["--", "--", "--"]
      : [Math.floor(ms / 3600_000), Math.floor((ms % 3600_000) / 60_000), Math.floor((ms % 60_000) / 1000)].map((n) =>
          String(n).padStart(2, "0"),
        );
  const units = [t.hours, t.minutes, t.seconds];

  return (
    <div className="flex items-center gap-2 text-sm" role="timer" aria-label={`${t.endsIn} ${parts[0]} ${t.hours} ${parts[1]} ${t.minutes}`}>
      <span className="flex items-center gap-1 text-ink-3"><ClockIcon size={16} /> {t.endsIn}</span>
      <span className="flex items-center gap-1" aria-hidden="true">
        {parts.map((p, i) => (
          <span key={i} className="flex items-baseline gap-0.5 rounded-lg bg-plum px-2 py-1 font-mono text-sm font-bold tabular-nums text-white">
            {p}
            <span className="font-sans text-xs font-medium text-white/85">{units[i]}</span>
          </span>
        ))}
      </span>
    </div>
  );
}

export function DailyDeals() {
  const { t } = useStore();
  const { state, retry } = useProducts("deals");
  return (
    <Section id="deals" title={t.dailyDeals} subtitle={t.dailyDealsSub} aside={<Countdown />} demoNote={t.demoRatingsNote} href="/deals" linkLabel={t.viewAll}>
      <ProductRail
        label={t.dailyDeals}
        loading={state.status === "loading"}
        error={state.status === "error"}
        onRetry={retry}
        products={state.status === "ready" ? inStock(state.products) : undefined}
      />
    </Section>
  );
}
