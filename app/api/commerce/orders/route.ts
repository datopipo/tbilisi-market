import { orderOwner } from "@/lib/commerce/accounts";
import { fulfillmentLines } from "@/lib/fulfillment/lines";
import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { enabled, customerIdentity, ownerHash } from '@/lib/commerce/auth';
import { isStorageError, readCommerce, transact } from '@/lib/commerce/store';
import { checkout } from '@/lib/commerce/checkout';
import { readCatalog } from '@/lib/admin/catalog-store';
import { sameOrigin } from '@/lib/admin/auth';
import { browserOrders } from '@/lib/marketplace';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };
export async function GET(req: NextRequest) {
  if (!enabled()) return NextResponse.json({ error: 'Shared sandbox is not configured.' }, { status: 503, headers });
  const identity = customerIdentity(req);
  if (!identity) return NextResponse.json({ error: 'Customer session required.' }, { status: 401, headers });
  try {
    const { data } = await readCommerce();
    const orders = data.orders.filter(o => o.owner === orderOwner(data,identity)).map(o => o.order);
    const groups=new Map(Object.entries(data.bookings??{}).flatMap(([id,b])=>b.lineIds.map(line=>[line,id] as const)));
    const parts = orders.flatMap(order=>{
      let gross=0;
      const netCents=(amount:number)=>order.subtotal>0?Math.round(amount*(order.subtotal-order.discount)/order.subtotal*100):0;
      const amounts=new Map(order.items.map(item=>{
        const before=netCents(gross);
        gross+=item.quantity*item.unitPrice;
        return [item.key,(netCents(gross)-before)/100] as const;
      }));
      return browserOrders([order],Date.now()).flatMap(fulfillmentLines).map(o=>{
        const status=data.statuses[o.id]??data.statuses[o.shopOrderId]??o.status;
        const progress=data.progress?.[o.id];
        const payable=order.payment==="cash" && !["cancelled","returned","out_of_stock","delivered"].includes(status) && progress?.stage!=="returning";
        const group=groups.get(o.id);
        return {...o,status,progress,origin:"server" as const,bookingGroup:group??(data.dispatchRefs?.[o.id]?o.id:undefined),trackingUrl:group?data.bookings?.[group]?.quickshipper?.trackingUrl||undefined:undefined,courierDue:payable?amounts.get(o.lines[0].key??"")??0:0};
      });
    });
    return NextResponse.json({ orders, parts }, { headers });
  } catch { return NextResponse.json({ error: 'Order storage unavailable.' }, { status: 503, headers }); }
}
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Invalid origin.' }, { status: 403 });
  if (!enabled()) return NextResponse.json({ error: 'Shared sandbox is not configured.' }, { status: 503 });
  const identity = customerIdentity(req);
  if (!identity) return NextResponse.json({ error: 'Reload checkout to start a customer session.' }, { status: 401 });
  const raw = await req.text();
  if (raw.length > 50000) return NextResponse.json({ error: 'Request too large.' }, { status: 413 });
  let body; try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  if (!body || typeof body.requestId !== 'string' || !/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId)) return NextResponse.json({ error: 'Checkout request ID required.' }, { status: 400 });
  let products;
  try { products = (await readCatalog()).document.products; }
  catch { return NextResponse.json({ error: 'The catalog is temporarily unavailable. Your order was not placed; please try again.' }, { status: 503, headers }); }
  try {

    const fingerprint = createHash('sha256').update(JSON.stringify(body.order)).digest('hex');
    const order = await transact(db => {
      const owner=orderOwner(db,identity);
      const previous = db.orders.find(o => o.owner === owner && o.requestId === body.requestId);
      if (previous) {
        if (previous.fingerprint !== fingerprint) throw new Error('This request ID belongs to a different checkout.');
        return previous.order;
      }
      const order = checkout(body.order, products, db);
      db.orders.push({ order, owner, requestId: body.requestId, fingerprint });
      for (const part of browserOrders([order], Date.now())) db.events.push({ orderId: part.id, status: 'new', at: order.createdAt, actor: 'customer' });
      return order;
    });
    return NextResponse.json({ order }, { status: 201, headers });
  } catch (e) {
    // Retrying is safe: the same requestId returns the order if the earlier attempt was saved.
    if (isStorageError(e)) return NextResponse.json({ error: 'Order storage is temporarily unavailable. Please try again; your order will not be placed twice.' }, { status: 503, headers });
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Order could not be saved.' }, { status: 409, headers });
  }
}
