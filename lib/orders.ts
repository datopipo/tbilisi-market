import type { CartItem, Localized } from "./types";

export type PaymentMethod = "card" | "cash";

export type Address = {
  id: string;
  label: string;
  districtId: string;
  street: string;
  building: string;
  apartment?: string;
  floor?: string;
  instructions?: string;
  isDefault?: boolean;
};

export type Profile = { name: string; phone: string; email: string };

export type Order = {
  id: string;
  createdAt: number;
  items: (CartItem & { name: Localized; unitPrice: number; image: string; sellerId?: string; sku?: string })[];
  contact: Profile;
  address: Omit<Address, "id" | "label" | "isDefault">;
  window: { day: "today" | "tomorrow"; slot: string };
  payment: PaymentMethod;
  service?: import("./shipping").Service;
  prepaid?: number;
  cashDue?: number;
  subtotal: number;
  discount: number;
  promoCode?: string;
  delivery: number;
  total: number;
  /** Demo only: every order is simulated. */
  demo: true;
  serverStored?: boolean;
};

/** Order number like TM-482913, never reused within this browser. */
export function newOrderId(existing: string[]): string {
  let id = "";
  do id = `TM-${Math.floor(100000 + Math.random() * 900000)}`;
  while (existing.includes(id));
  return id;
}

export type StatusStep = { key: "placed" | "confirmed" | "packed" | "courier" | "delivered"; label: Localized; at: number };

/** Customer orders never advance just because time has passed. */
export function orderTimeline(order: Order): StatusStep[] {
  return [{ key: "placed", label: { ka: "შეკვეთა მიღებულია", en: "Order placed" }, at: order.createdAt }];
}

export function currentStep(order: Order, _now = Date.now()): StatusStep {
  return orderTimeline(order)[0];
}

/** Delivery slots offered at checkout (demo values). */
export const SLOTS = ["10:00–14:00", "14:00–18:00", "18:00–22:00"];
