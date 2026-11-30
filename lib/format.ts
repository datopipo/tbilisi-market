import type { Lang } from "./types";

/** Formats a lari amount, e.g. 1 249.90 ₾ (ka) or ₾1,249.90 (en). */
export function formatPrice(value: number, lang: Lang): string {
  // Formatted by hand so output is identical on server and client regardless of ICU data.
  const cents = Math.round(Math.abs(value) * 100);
  const whole = Math.floor(cents / 100).toString();
  const frac = cents % 100 ? `.${String(cents % 100).padStart(2, "0")}` : "";
  const sep = lang === "ka" ? " " : ",";
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  const num = `${value < 0 ? "−" : ""}${grouped}${frac}`;
  return lang === "ka" ? `${num} ₾` : `₾${num}`;
}

export function discountPercent(price: number, oldPrice?: number): number {
  if (!oldPrice || oldPrice <= price) return 0;
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}

/**
 * Formats a Georgian number as +995 5XX XX XX XX.
 * Accepts input with or without the country code.
 */
export function formatGeorgianPhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("995")) digits = digits.slice(3);
  digits = digits.slice(0, 9);
  const parts = [digits.slice(0, 3), digits.slice(3, 5), digits.slice(5, 7), digits.slice(7, 9)].filter(Boolean);
  return parts.length ? `+995 ${parts.join(" ")}` : "+995 ";
}

/** Valid Georgian mobile: 9 digits starting with 5. */
export function isValidGeorgianMobile(raw: string): boolean {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("995")) digits = digits.slice(3);
  return /^5\d{8}$/.test(digits);
}

export function pluralReviews(count: number, lang: Lang): string {
  if (lang === "ka") return `${count} შეფასება`;
  return `${count} ${count === 1 ? "review" : "reviews"}`;
}
