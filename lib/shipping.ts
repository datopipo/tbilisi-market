import type { District } from "./types";

// Sandbox tariff fixtures in GEL. Replace with contracted services before live checkout.
export const demoExpressPickup = "თბილისი, საბურთალო — საცდელი ფილიალი";
export type Service = "standard" | "express";
export type ShippingLine = { productId: string; sellerId: string; quantity: number };
const compact = new Set(["p01", "p02"]);
export function shippingOptions(lines: ShippingLine[], district: District, free: boolean, now = Date.now()) {
  const shops = new Set(lines.map(l => l.sellerId));
  const standard = [...shops].reduce((sum,id) => sum + (lines.filter(l=>l.sellerId===id).every(l=>compact.has(l.productId)&&l.quantity===1) ? 6 : 12),0);
  const express = lines.length > 0 && lines.every(l=>compact.has(l.productId)&&l.quantity===1 && l.sellerId==="s-digital") && district.sameDay && new Date(now+4*3600000).getUTCHours()<14;
  return { standard: free ? 0 : standard, express: express ? (free ? 0 : 30) : null, shipments: shops.size };
}
