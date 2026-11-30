import type { District } from "./types";

/**
 * DEMO DELIVERY CONFIGURATION
 * Fees, windows and the free-delivery threshold are sample values.
 * Change them here — every component reads from this file.
 */
export const FREE_DELIVERY_THRESHOLD = 100; // ₾
export const SAME_DAY_CUTOFF_HOUR = 14; // orders before 14:00 arrive today

export const DISTRICTS: District[] = [
  { id: "vake", name: { ka: "ვაკე", en: "Vake" }, fee: 4, window: { ka: "დღეს, 16:00–20:00", en: "Today, 16:00–20:00" }, sameDay: true },
  { id: "saburtalo", name: { ka: "საბურთალო", en: "Saburtalo" }, fee: 4, window: { ka: "დღეს, 16:00–20:00", en: "Today, 16:00–20:00" }, sameDay: true },
  { id: "vera", name: { ka: "ვერა", en: "Vera" }, fee: 4, window: { ka: "დღეს, 15:00–19:00", en: "Today, 15:00–19:00" }, sameDay: true },
  { id: "mtatsminda", name: { ka: "მთაწმინდა", en: "Mtatsminda" }, fee: 5, window: { ka: "დღეს, 17:00–21:00", en: "Today, 17:00–21:00" }, sameDay: true },
  { id: "didi-dighomi", name: { ka: "დიდი დიღომი", en: "Didi Dighomi" }, fee: 6, window: { ka: "დღეს, 18:00–22:00", en: "Today, 18:00–22:00" }, sameDay: true },
  { id: "didube", name: { ka: "დიდუბე", en: "Didube" }, fee: 5, window: { ka: "დღეს, 17:00–21:00", en: "Today, 17:00–21:00" }, sameDay: true },
  { id: "nadzaladevi", name: { ka: "ნაძალადევი", en: "Nadzaladevi" }, fee: 6, window: { ka: "ხვალ, 10:00–14:00", en: "Tomorrow, 10:00–14:00" }, sameDay: false },
  { id: "gldani", name: { ka: "გლდანი", en: "Gldani" }, fee: 7, window: { ka: "ხვალ, 10:00–14:00", en: "Tomorrow, 10:00–14:00" }, sameDay: false },
  { id: "isani", name: { ka: "ისანი", en: "Isani" }, fee: 6, window: { ka: "დღეს, 18:00–22:00", en: "Today, 18:00–22:00" }, sameDay: true },
  { id: "samgori", name: { ka: "სამგორი", en: "Samgori" }, fee: 7, window: { ka: "ხვალ, 12:00–16:00", en: "Tomorrow, 12:00–16:00" }, sameDay: false },
  { id: "chughureti", name: { ka: "ჩუღურეთი", en: "Chughureti" }, fee: 5, window: { ka: "დღეს, 16:00–20:00", en: "Today, 16:00–20:00" }, sameDay: true },
  { id: "krtsanisi", name: { ka: "კრწანისი", en: "Krtsanisi" }, fee: 8, window: { ka: "ხვალ, 12:00–16:00", en: "Tomorrow, 12:00–16:00" }, sameDay: false },
];

export const DEFAULT_DISTRICT_ID = "vake";

export function getDistrict(id: string | null | undefined): District {
  return DISTRICTS.find((d) => d.id === id) ?? DISTRICTS[0];
}

/** Delivery fee for a subtotal in a district. Free above the threshold. */
export function deliveryFee(subtotal: number, district: District): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : district.fee;
}
