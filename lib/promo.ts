import type { Lang } from "./types";

/**
 * DEMO PROMO CODES. Configure here; nothing is validated on a server.
 */
export type Promo = {
  code: string;
  kind: "percent" | "fixed" | "freeDelivery";
  value: number;
  minSubtotal?: number;
  label: Record<Lang, string>;
};

export const PROMOS: Promo[] = [
  { code: "TBILISI10", kind: "percent", value: 10, label: { ka: "10% ფასდაკლება", en: "10% off" } },
  { code: "ALFAMA20", kind: "fixed", value: 20, minSubtotal: 150, label: { ka: "20 ₾ ფასდაკლება 150 ₾-დან", en: "₾20 off orders over ₾150" } },
  { code: "FREESHIP", kind: "freeDelivery", value: 0, label: { ka: "უფასო მიტანა", en: "Free delivery" } },
];

export type PromoCheck = { ok: true; promo: Promo } | { ok: false; reason: "unknown" | "minimum"; minSubtotal?: number };

export function checkPromo(raw: string, subtotal: number): PromoCheck {
  const promo = PROMOS.find((p) => p.code === raw.trim().toUpperCase());
  if (!promo) return { ok: false, reason: "unknown" };
  if (promo.minSubtotal && subtotal < promo.minSubtotal) return { ok: false, reason: "minimum", minSubtotal: promo.minSubtotal };
  return { ok: true, promo };
}

/** Discount in lari for a subtotal (delivery handled separately). */
export function promoDiscount(promo: Promo | undefined, subtotal: number): number {
  if (!promo || (promo.minSubtotal && subtotal < promo.minSubtotal)) return 0;
  if (promo.kind === "percent") return Math.round(subtotal * promo.value) / 100;
  if (promo.kind === "fixed") return Math.min(promo.value, subtotal);
  return 0;
}
