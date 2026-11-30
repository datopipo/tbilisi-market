import { readCatalog } from "@/lib/admin/catalog-store";
import { committedStock } from "@/lib/commerce/inventory";
import { demoExpressPickup } from "@/lib/shipping";
import { fulfillmentLines } from "@/lib/fulfillment/lines";
import { NextRequest, NextResponse } from 'next/server';
import { sellerIdentity } from '@/lib/commerce/auth';
import { isStorageError, readCommerce, transact } from '@/lib/commerce/store';
import { sameOrigin } from '@/lib/admin/auth';
import { browserOrders } from '@/lib/marketplace';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };
export async function GET(req: NextRequest) {
  const sellerId = sellerIdentity(req);
  if (!sellerId) return NextResponse.json({ error: 'შედით მაღაზიის ანგარიშში.' }, { status: 401, headers });
  try {
    const { data } = await readCommerce();
    // Lines handed to a courier stay on the board read-only until delivered, so the shop can see them.
    const statusOf = (o: { id: string; shopOrderId: string; status: string }) => data.dispatchRefs?.[o.id] ? 'courier' : data.statuses[o.id] ?? data.statuses[o.shopOrderId] ?? o.status;
    const orders = browserOrders(data.orders.map(o => o.order), Date.now()).flatMap(fulfillmentLines).filter(o => o.sellerId === sellerId).filter(o => ['new','confirmed','packed','out_of_stock','courier'].includes(statusOf(o))).map(o => ({
      id: o.id, shopOrderId: o.shopOrderId, createdAt: o.createdAt, sellerId, origin: 'server',
      status: statusOf(o), courierRef: data.dispatchRefs?.[o.id], pickup: data.orders.find(r=>r.order.id===o.parentOrderId)?.order.service==='express' ? demoExpressPickup : data.pickupByOrder?.[o.id] ?? data.pickupByOrder?.[o.shopOrderId] ?? '',
      lines: o.lines.map(l => ({ productId: l.productId, name: l.name, sku: l.sku || l.productId }))
    }));
    const locations = data.pickupLocations?.[sellerId] ?? (data.shops[sellerId]?.pickupAddress ? [data.shops[sellerId]!.pickupAddress] : []);
    return NextResponse.json({ orders, locations: sellerId==="s-digital"?[...new Set([...locations,demoExpressPickup])]:locations }, { headers });
  } catch { return NextResponse.json({ error: 'შეკვეთების საცავი დროებით მიუწვდომელია.' }, { status: 503, headers }); }
}
export async function PATCH(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'არასწორი მოთხოვნა.' }, { status: 403 });
  const sellerId = sellerIdentity(req);
  if (!sellerId) return NextResponse.json({ error: 'შედით მაღაზიის ანგარიშში.' }, { status: 401 });
  const raw = await req.text();
  if (raw.length > 10000) return NextResponse.json({ error: 'მოთხოვნა ძალიან დიდია.' }, { status: 413 });
  let b; try { b = JSON.parse(raw); } catch { return NextResponse.json({ error: 'არასწორი მოთხოვნა.' }, { status: 400 }); }
  try {
    const catalog=b?.expectedStatus==="out_of_stock" && b.status!=="out_of_stock" ? (await readCatalog()).document.products : [];
    await transact(db => {
      if (b?.action === 'addLocation') {
        const address = typeof b.address === 'string' ? b.address.trim() : '';
        if (address.length < 5 || address.length > 240) throw new Error('მიუთითეთ სრული მისამართი.');
        db.pickupLocations ??= {};
        const previous = db.pickupLocations[sellerId] ?? [db.shops[sellerId]?.pickupAddress].filter((v): v is string => !!v);
        db.pickupLocations[sellerId] = [...new Set([...previous, address])];
        return;
      }
      const order = browserOrders(db.orders.map(o => o.order), Date.now()).flatMap(fulfillmentLines).find(o => o.id === b?.orderId && o.sellerId === sellerId);
      if (!order) throw new Error('შეკვეთა ვერ მოიძებნა.');
      const status = db.statuses[order.id] ?? db.statuses[order.shopOrderId] ?? 'new';
      if (db.dispatchRefs?.[order.id]) throw new Error('პოზიცია უკვე გადაცემულია საკურიერო მომსახურებისთვის.');
      if (status !== b.expectedStatus) throw new Error('შეკვეთა შეიცვალა. განაახლეთ გვერდი და სცადეთ თავიდან.');
      let next = status;
      if (b.action === 'setStatus') {
        if (!['new','confirmed','packed','out_of_stock'].includes(status) || !['confirmed','packed','out_of_stock'].includes(b.status)) throw new Error('არასწორი სტატუსი.');
        const locations = db.pickupLocations?.[sellerId] ?? [db.shops[sellerId]?.pickupAddress].filter(Boolean);
        const express=db.orders.find(r=>r.order.id===order.parentOrderId)?.order.service==="express";
        if (express && b.status!=="out_of_stock" && b.pickup!==demoExpressPickup) throw new Error("ექსპრესისთვის აირჩიეთ წინასწარ მითითებული ფილიალი.");
        if (sellerId==="s-digital" && !locations.includes(demoExpressPickup)) locations.push(demoExpressPickup);
        if ((b.status !== 'out_of_stock'  || b.pickup) && !locations.includes(b.pickup)) throw new Error('აირჩიეთ გატანის მისამართი.');
        if (status==="out_of_stock" && b.status!=="out_of_stock") {
          const line=order.lines[0];
          const stock=catalog.find(p=>p.id===line.productId)?.stock??0;
          if ((committedStock(db).get(line.productId)??0)+line.qty>stock) throw new Error("მარაგი აღარ არის საკმარისი.");
        }
        db.pickupByOrder ??= {};
        db.pickupByOrder[order.id] = b.pickup || '';
        next = b.status;
      }
      else throw new Error('არასწორი მოქმედება.');
      db.statuses[order.id] = next;
      db.events.push({ orderId: order.id, status: next, at: Date.now(), actor: sellerId });
    });
    return NextResponse.json({ ok: true }, { headers });
  } catch (e) {
    if (isStorageError(e)) return NextResponse.json({ error: 'საცავი დროებით მიუწვდომელია. განაახლეთ გვერდი და სცადეთ თავიდან.' }, { status: 503, headers });
    return NextResponse.json({ error: e instanceof Error ? e.message : 'ცვლილება ვერ შეინახა.' }, { status: 409, headers });
  }
}
