import { committedStock } from "./inventory";
import { shippingOptions } from "@/lib/shipping";
import { randomInt } from 'node:crypto';
import { DISTRICTS } from '@/lib/delivery';
import { isValidGeorgianMobile } from '@/lib/format';
import { type Order } from '@/lib/orders';
import { checkPromo, promoDiscount } from '@/lib/promo';
import { unitPrice } from '@/lib/products';
import { browserOrders, getSeller, sellerIdFor } from '@/lib/marketplace';
import type { Product } from '@/lib/types';
import type { Commerce } from './store';
const object = (v: unknown): Record<string, unknown> => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Invalid checkout data.'); return v as Record<string, unknown>; };
const string = (v: unknown, max = 200, optional = false) => { if (optional && (v === undefined || v === '')) return ''; if (typeof v !== 'string' || !v.trim() || v.length > max) throw new Error('Check your contact and address fields.'); return v.trim(); };
const money = (v: number) => Math.round(v * 100) / 100;
/** Readable order number such as TM-7KQ4-M2XD: no 0/O or 1/I/L, easy to read out to a courier. */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
function orderNumber(taken: (id: string) => boolean) {
  for (;;) {
    const code = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
    const id = `TM-${code.slice(0, 4)}-${code.slice(4)}`;
    if (!taken(id)) return id;
  }
}
export function checkout(input: unknown, products: Product[], db: Commerce): Order {
  const b = object(input), contact = object(b.contact), address = object(b.address);
  const district = DISTRICTS.find(d => d.id === address.districtId);
  if (!district) throw new Error('Choose a supported district.');
  const phone = string(contact.phone, 30);
  if (!isValidGeorgianMobile(phone)) throw new Error('Enter a valid Georgian mobile number.');
  const email = string(contact.email, 254, true);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Check your email.');
  if (b.payment !== 'card' && b.payment !== 'cash') throw new Error('Invalid payment method.');
  if (!Array.isArray(b.items) || b.items.length < 1 || b.items.length > 100) throw new Error('Cart must contain 1–100 lines.');
  const requested = new Map<string, number>();
  const keys = new Set<string>();
  const items = b.items.map(raw => {
    const i = object(raw);
    const p = products.find(p => p.id === i.productId);
    if (!p || !Number.isSafeInteger(i.quantity) || Number(i.quantity) < 1 || Number(i.quantity) > 1000) throw new Error('Invalid item or quantity.');
    const sellerId = sellerIdFor(p);
    if (getSeller(sellerId)?.status !== 'active' || db.shops[sellerId]?.vacation) throw new Error('This shop is not accepting orders.');
    const variant: Record<string, string> = {};
    const selected = i.variant === undefined ? {} : object(i.variant);
    for (const group of p.variants ?? []) {
      const option = group.options.find(o => o.id === selected[group.id] && o.inStock !== false);
      if (!option) throw new Error('A selected product option is unavailable.');
      variant[group.id] = option.id;
    }
    if (Object.keys(selected).some(k => !(p.variants ?? []).some(g => g.id === k))) throw new Error('Unknown product option.');
    const key = p.id + (Object.keys(variant).length ? '#' + Object.keys(variant).sort().map(k => `${k}:${variant[k]}`).join('|') : '');
    if (keys.has(key)) throw new Error('Duplicate cart line.');
    keys.add(key);
    requested.set(p.id, (requested.get(p.id) ?? 0) + Number(i.quantity));
    return { key, productId: p.id, sellerId, sku: p.sku, variant: Object.keys(variant).length ? variant : undefined, quantity: Number(i.quantity), name: p.name, image: p.image, unitPrice: money(unitPrice(p, variant)) };
  });
  const reserved=committedStock(db);
  for (const [id, quantity] of requested) if (quantity + (reserved.get(id) ?? 0) > products.find(p => p.id === id)!.stock) throw new Error('Stock changed. Reduce the quantity or remove unavailable items.');
  const subtotal = money(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0));
  const code = string(b.promoCode, 50, true);
  const checked = code ? checkPromo(code, subtotal) : undefined;
  if (checked && !checked.ok) throw new Error('Promo code is invalid for this order.');
  const promo = checked?.ok ? checked.promo : undefined;
  const discount = money(promoDiscount(promo, subtotal));
  const service=b.service;
  if (service!=="standard" && service!=="express") throw new Error("Select a delivery service.");
  const delivery=shippingOptions(items,district,promo?.kind==="freeDelivery")[service];
  if(delivery===null) throw new Error("Express delivery is unavailable. Select standard delivery.");
  const total = money(subtotal - discount + delivery);
  if (typeof b.total !== 'number' || !Number.isFinite(b.total) || Math.abs(b.total - total) > 0.009) throw new Error('Prices changed. Refresh your cart before placing the order.');
  return {
    id: orderNumber(id => db.orders.some(o => o.order.id === id)), createdAt: Date.now(), demo: true, serverStored: true, items,
    contact: { name: string(contact.name, 100), phone, email },
    address: { districtId: district.id, street: string(address.street), building: string(address.building, 50), apartment: string(address.apartment, 50, true), floor: string(address.floor, 30, true), instructions: string(address.instructions, 200, true) },
    service, prepaid:b.payment==="card"?total:delivery, cashDue:b.payment==="cash"?money(subtotal-discount):0, window: { day: service==="express"?"today":"tomorrow", slot: "" }, payment: b.payment, subtotal, discount, promoCode: promo?.code, delivery, total,
  };
}
