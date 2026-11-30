import { DISTRICTS, deliveryFee, getDistrict } from "./delivery";
import { currentStep, type Order } from "./orders";
import { PRODUCTS, getProduct } from "./products";
import { topOf } from "./taxonomy";
import type { Localized, Product } from "./types";

/**
 * DEMO MARKETPLACE DATA
 * Sellers, their orders and payouts are generated sample data for the admin
 * and seller boards. Nothing here is a real shop, customer or payment.
 */

export type SellerStatus = "active" | "pending" | "paused";

export type Seller = {
  id: string;
  name: Localized;
  owner: string;
  districtId: string;
  phone: string;
  email: string;
  /** Marketplace commission, percent of item value. */
  commission: number;
  status: SellerStatus;
  joined: string; // ISO date
  about: Localized;
  /** Top-level category ids this shop sells in. */
  departments: string[];
};

export const SELLERS: Seller[] = [
  {
    id: "s-digital", name: { ka: "ციფრული სამყარო", en: "Tsifruli Digital" }, owner: "ლევან ბერიძე",
    districtId: "saburtalo", phone: "+995 555 12 34 56", email: "shop@tsifruli.example", commission: 8, status: "active",
    joined: "2024-03-12", departments: ["computers", "phones-gadgets", "tv-audio-video", "gaming", "office-workspace"],
    about: { ka: "ტელეფონები, ლეპტოპები და აუდიო — ოფიციალური გარანტიით.", en: "Phones, laptops and audio with official warranty." },
  },
  {
    id: "s-appliance", name: { ka: "ტექნო დიდუბე", en: "Didube Appliances" }, owner: "ნინო კაპანაძე",
    districtId: "didube", phone: "+995 577 20 30 40", email: "hello@didube-tech.example", commission: 9, status: "active",
    joined: "2024-06-01", departments: ["appliances"],
    about: { ka: "საყოფაცხოვრებო ტექნიკა მიტანით და მონტაჟით.", en: "Home appliances with delivery and installation." },
  },
  {
    id: "s-home", name: { ka: "ვერის სახლი", en: "Vera Home Studio" }, owner: "თამარ გოგოლაძე",
    districtId: "vera", phone: "+995 591 44 55 66", email: "studio@verahome.example", commission: 12, status: "active",
    joined: "2024-01-20", departments: ["home-interior"],
    about: { ka: "თეთრეული, ავეჯი და სამზარეულოს ნივთები.", en: "Linen, furniture and kitchenware." },
  },
  {
    id: "s-beauty", name: { ka: "ვარდი ბიუთი", en: "Vardi Beauty" }, owner: "ანა ლომიძე",
    districtId: "vake", phone: "+995 599 70 80 90", email: "care@vardi.example", commission: 15, status: "active",
    joined: "2025-02-14", departments: ["beauty-care"],
    about: { ka: "კანის მოვლა და პარფიუმერია ვაკიდან.", en: "Skincare and fragrance from Vake." },
  },
  {
    id: "s-kids", name: { ka: "ბავშვთა კუთხე", en: "Kids Corner" }, owner: "გიორგი ჯაფარიძე",
    districtId: "gldani", phone: "+995 558 11 22 33", email: "toys@kidscorner.example", commission: 12, status: "active",
    joined: "2024-09-05", departments: ["kids", "kids-gifts"],
    about: { ka: "სათამაშოები და საჩუქრები ყველა ასაკისთვის.", en: "Toys and gifts for every age." },
  },
  {
    id: "s-sport", name: { ka: "მთა და ველი", en: "Mta & Veli Sport" }, owner: "დავით ხუციშვილი",
    districtId: "didi-dighomi", phone: "+995 568 90 10 20", email: "team@mtaveli.example", commission: 10, status: "active",
    joined: "2024-04-28", departments: ["sports-leisure", "music"],
    about: { ka: "ველოსიპედები, ლაშქრობა და ფიტნესი.", en: "Bikes, hiking and fitness gear." },
  },
  {
    id: "s-craft", name: { ka: "ქართული ხელობა", en: "Georgian Craft Co." }, owner: "მარიამ ცერცვაძე",
    districtId: "mtatsminda", phone: "+995 595 33 44 55", email: "hi@georgiancraft.example", commission: 10, status: "active",
    joined: "2025-05-10", departments: [],
    about: { ka: "ქართველი ოსტატების ნამუშევრები: კერამიკა, ხე, თამაშები.", en: "Work by Georgian makers: ceramics, wood, games." },
  },
  {
    id: "s-tea", name: { ka: "ბათუმის ჩაის სახლი", en: "Batumi Tea House" }, owner: "ირაკლი ნაკაშიძე",
    districtId: "chughureti", phone: "+995 551 66 77 88", email: "tea@batumitea.example", commission: 12, status: "pending",
    joined: "2026-11-24", departments: [],
    about: { ka: "აჭარული ჩაი და სანელებლები. განაცხადი განხილვაშია.", en: "Adjarian tea and spices. Application under review." },
  },
  {
    id: "s-fashion", name: { ka: "ლილო სტილი", en: "Lilo Style" }, owner: "სოფო მაისურაძე",
    districtId: "isani", phone: "+995 593 21 43 65", email: "shop@lilostyle.example", commission: 14, status: "pending",
    joined: "2026-11-26", departments: [],
    about: { ka: "ქალის და მამაკაცის ტანსაცმელი. განაცხადი განხილვაშია.", en: "Women's and men's clothing. Application under review." },
  },
];

export function getSeller(id: string | null | undefined): Seller | undefined {
  return SELLERS.find((s) => s.id === id);
}

/** Which shop sells a product: Georgian-made goods go to the craft shop, the rest by department. */
export function sellerIdFor(p: Product): string {
  if (p.sellerId) return p.sellerId;
  if (p.madeInGeorgia) return "s-craft";
  const top = topOf(p.category);
  return SELLERS.find((s) => s.departments.includes(top))?.id ?? "s-digital";
}

export function sellerProducts(sellerId: string, products: Product[] = PRODUCTS): Product[] {
  return products.filter((p) => sellerIdFor(p) === sellerId);
}

// ---------------------------------------------------------------- orders

export type OrderStatus = "new" | "confirmed" | "packed" | "courier" | "delivered" | "cancelled" | "returned" | "out_of_stock";
export const ORDER_STATUSES: OrderStatus[] = ["new", "confirmed", "packed", "courier", "delivered", "cancelled", "returned", "out_of_stock"];
export const OPEN_STATUSES: OrderStatus[] = ["new", "confirmed", "packed", "courier"];

export const STATUS_LABEL: Record<OrderStatus, Localized> = {
  out_of_stock: { ka: "არ არის მარაგში", en: "Out of stock" },
  new: { ka: "ახალი", en: "New" },
  confirmed: { ka: "დადასტურებული", en: "Confirmed" },
  packed: { ka: "მზადაა ასაღებად", en: "Ready for pickup" },
  courier: { ka: "კურიერთან", en: "With courier" },
  delivered: { ka: "მიტანილი", en: "Delivered" },
  cancelled: { ka: "გაუქმებული", en: "Cancelled" },
  returned: { ka: "დაბრუნებული", en: "Returned" },
};

/** The next step a seller can move an order to. */
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  new: "confirmed",
  confirmed: "packed",
  // Carrier handover requires a confirmed booking and receipt.

};

export type MarketLine = { key?: string; sku?: string; variant?: Record<string, string>; productId: string; name: Localized; qty: number; unitPrice: number };

/** One seller's part of a customer order (a marketplace sub-order). */
export type MarketOrder = {
  id: string;
  createdAt: number;
  bookingGroup?: string;
  courierDue?: number;
  /** Courier tracking page, when the shipment was booked through QuickShipper. */
  trackingUrl?: string;
  progress?: {stage:string;attempts:number;refundDue?:number};
  parentOrderId?: string;
  address?: Order["address"];
  sellerId: string;
  customer: string;
  phone: string;
  districtId: string;
  lines: MarketLine[];
  payment: "card" | "cash";
  status: OrderStatus;
  itemsTotal: number;
  delivery: number;
  /** "demo" for generated orders, "browser" for orders placed in this browser's storefront. */
  origin: "demo" | "browser" | "server";
};

const FIRST = ["ნინო", "გიორგი", "მარიამ", "ლუკა", "ანა", "დავით", "თამარ", "ნიკა", "ელენე", "საბა", "ქეთი", "ლევან", "სალომე", "ირაკლი", "ბარბარე"];
const LAST = ["ბ.", "კ.", "მ.", "ჯ.", "გ.", "ლ.", "ხ.", "წ.", "ნ.", "ც."];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Midnight in Tbilisi (UTC+4, no DST) for the day containing `now`. */
export function tbilisiMidnight(now: number): number {
  const offset = 4 * HOUR;
  return Math.floor((now + offset) / DAY) * DAY - offset;
}

/**
 * 30 days of generated orders. Seeded by the Tbilisi calendar day, so the list
 * is stable through a day and identical in every browser.
 */
export function demoOrders(now: number, days = 30): MarketOrder[] {
  const midnight = tbilisiMidnight(now);
  const dayNo = Math.round(midnight / DAY);
  const rand = rng(dayNo);
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];
  const bySeller = SELLERS.filter((s) => s.status === "active").map((s) => ({ s, products: sellerProducts(s.id).filter((p) => p.stock > 0) }))
    .filter((x) => x.products.length);
  const orders: MarketOrder[] = [];
  let n = 0;
  for (let d = days - 1; d >= 0; d--) {
    const dayStart = midnight - d * DAY;
    const count = 3 + Math.floor(rand() * 5) + (new Date(dayStart + 4 * HOUR).getUTCDay() % 6 === 0 ? 2 : 0) + (d === 0 ? 4 : 0);
    for (let i = 0; i < count; i++) {
      const createdAt = Math.round(dayStart + (9 + rand() * 13) * HOUR);
      if (createdAt > now) continue;
      const { s, products } = pick(bySeller);
      const lineCount = rand() < 0.75 ? 1 : 2;
      const lines: MarketLine[] = [];
      for (let l = 0; l < lineCount; l++) {
        const p = pick(products);
        if (lines.some((x) => x.productId === p.id)) continue;
        lines.push({ productId: p.id, name: p.name, qty: p.price > 300 ? 1 : 1 + Math.floor(rand() * 2), unitPrice: p.price });
      }
      const itemsTotal = round(lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0));
      const district = pick(DISTRICTS);
      const age = now - createdAt;
      const roll = rand();
      let status: OrderStatus =
        age < 3 * HOUR ? "new" : age < 6 * HOUR ? "confirmed" : age < 10 * HOUR ? "packed" : age < 24 * HOUR ? "courier" : "delivered";
      if (roll < 0.05 && status !== "new") status = "cancelled";
      else if (status === "delivered" && roll > 0.975) status = "returned";
      n++;
      orders.push({
        id: `TM-${100000 + ((dayNo * 7919 + n * 104729) % 900000)}`,
        createdAt, sellerId: s.id, customer: `${pick(FIRST)} ${pick(LAST)}`,
        phone: `+995 5${Math.floor(rand() * 90 + 10)} ••• •${Math.floor(rand() * 90 + 10)}`,
        districtId: district.id, lines, payment: rand() < 0.62 ? "card" : "cash", status, itemsTotal,
        delivery: deliveryFee(itemsTotal, getDistrict(district.id)), origin: "demo",
      });
    }
  }
  // Keep the demo lively: every shop has one or two orders from the last couple
  // of hours waiting to be confirmed. They refresh hourly.
  const hourNo = Math.floor(now / HOUR);
  const recent = rng(hourNo);
  const anchor = hourNo * HOUR;
  bySeller.forEach(({ s, products }, si) => {
    const count = 1 + Math.floor(recent() * 2);
    for (let i = 0; i < count; i++) {
      const p = products[Math.floor(recent() * products.length)];
      const qty = p.price > 300 ? 1 : 1 + Math.floor(recent() * 2);
      const itemsTotal = round(qty * p.price);
      const district = DISTRICTS[Math.floor(recent() * DISTRICTS.length)];
      orders.push({
        id: `TM-${100000 + ((hourNo * 131 + si * 7 + i) % 900000)}`,
        createdAt: anchor - Math.floor((5 + recent() * 110) * 60_000), sellerId: s.id,
        customer: `${FIRST[Math.floor(recent() * FIRST.length)]} ${LAST[Math.floor(recent() * LAST.length)]}`,
        phone: `+995 5${Math.floor(recent() * 90 + 10)} ••• •${Math.floor(recent() * 90 + 10)}`,
        districtId: district.id, lines: [{ productId: p.id, name: p.name, qty, unitPrice: p.price }],
        payment: recent() < 0.6 ? "card" : "cash", status: "new", itemsTotal,
        delivery: deliveryFee(itemsTotal, district), origin: "demo",
      });
    }
  });
  return orders.sort((a, b) => b.createdAt - a.createdAt);
}

const STEP_TO_STATUS: Record<string, OrderStatus> = { placed: "new", confirmed: "confirmed", packed: "packed", courier: "courier", delivered: "delivered" };

/** Splits orders placed in this browser's storefront into one sub-order per seller. */
export function browserOrders(orders: Order[], now: number): MarketOrder[] {
  return orders.flatMap((o) => {
    const groups = new Map<string, MarketLine[]>();
    for (const item of o.items) {
      const p = getProduct(item.productId);
      const sid = item.sellerId ?? (p ? sellerIdFor(p) : "unassigned");
      groups.set(sid, [...(groups.get(sid) ?? []), { key: item.key, sku: item.sku ?? p?.sku, variant: item.variant, productId: item.productId, name: item.name, qty: item.quantity, unitPrice: item.unitPrice }]);
    }
    const status = STEP_TO_STATUS[currentStep(o, now).key];
    return [...groups.entries()].map(([sellerId, lines], i) => ({
      id: groups.size > 1 ? `${o.id}-${i + 1}` : o.id,
      parentOrderId: o.id, address: o.address, createdAt: o.createdAt, sellerId, customer: o.contact.name || "—", phone: o.contact.phone,
      districtId: o.address.districtId, lines, payment: o.payment, status,
      itemsTotal: round(lines.reduce((s, l) => s + l.qty * l.unitPrice, 0)),
      delivery: i === 0 ? o.delivery : 0, origin: "browser" as const,
    }));
  });
}

// ---------------------------------------------------------------- money

export const round = (n: number) => Math.round(n * 100) / 100;

/** Item value that counts toward sales: everything except cancelled and returned orders. */
export function countsAsSale(o: MarketOrder) {
  return o.status !== "out_of_stock" && o.status !== "cancelled" && o.status !== "returned";
}

export function commissionFor(o: MarketOrder): number {
  const s = getSeller(o.sellerId);
  return round((o.itemsTotal * (s?.commission ?? 10)) / 100);
}

export type Payout = { id: string; weekStart: number; weekEnd: number; orders: number; gross: number; commission: number; net: number; status: "paid" | "scheduled" };

/**
 * Weekly payouts (Monday to Sunday) of delivered orders. Past weeks are paid
 * the following Tuesday; the current week is scheduled.
 */
export function payouts(orders: MarketOrder[], now: number): Payout[] {
  const midnight = tbilisiMidnight(now);
  const dow = (new Date(midnight + 4 * HOUR).getUTCDay() + 6) % 7; // 0 = Monday
  const thisMonday = midnight - dow * DAY;
  const weeks: Payout[] = [];
  for (let w = 0; w < 5; w++) {
    const weekStart = thisMonday - w * 7 * DAY;
    const weekEnd = weekStart + 7 * DAY;
    const inWeek = orders.filter((o) => o.status === "delivered" && o.createdAt >= weekStart && o.createdAt < weekEnd);
    if (!inWeek.length) continue;
    const gross = round(inWeek.reduce((s, o) => s + o.itemsTotal, 0));
    const commission = round(inWeek.reduce((s, o) => s + commissionFor(o), 0));
    weeks.push({ id: `PO-${Math.round(weekStart / DAY)}`, weekStart, weekEnd, orders: inWeek.length, gross, commission, net: round(gross - commission), status: w === 0 ? "scheduled" : "paid" });
  }
  return weeks;
}

/** Daily item sales for the last `days` days, oldest first. */
export function dailySales(orders: MarketOrder[], now: number, days = 14): { day: number; total: number; count: number }[] {
  const midnight = tbilisiMidnight(now);
  return Array.from({ length: days }, (_, i) => {
    const day = midnight - (days - 1 - i) * DAY;
    const list = orders.filter((o) => countsAsSale(o) && o.createdAt >= day && o.createdAt < day + DAY);
    return { day, total: round(list.reduce((s, o) => s + o.itemsTotal, 0)), count: list.length };
  });
}

export const LOW_STOCK = 5;
