import { NextRequest, NextResponse } from "next/server";
import { authenticated, sameOrigin } from "@/lib/admin/auth";
import { isStorageError, readCommerce, transact, type Commerce } from "@/lib/commerce/store";
import { browserOrders, type MarketOrder, type OrderStatus } from "@/lib/marketplace";
import { fulfillmentLines } from "@/lib/fulfillment/lines";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store" };
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers });
class Conflict extends Error {}

/** Order of progress; a shop order with lines in different states shows its least advanced open one. */
const RANK: OrderStatus[] = ["new", "confirmed", "packed", "courier", "delivered", "returned", "out_of_stock", "cancelled"];

function lineStatus(db: Commerce, line: { id: string; shopOrderId: string; status: OrderStatus }): OrderStatus {
  if (db.statuses[line.id] === "delivered" || db.statuses[line.id] === "returned") return db.statuses[line.id];
  if (db.dispatchRefs?.[line.id]) return "courier";
  return db.statuses[line.id] ?? db.statuses[line.shopOrderId] ?? line.status;
}

/** Every shop order (one row per shop) stored on the server, with live statuses. */
function shopOrders(db: Commerce): MarketOrder[] {
  return browserOrders(db.orders.map(r => r.order), Date.now()).map(order => {
    const statuses = fulfillmentLines(order).map(line => lineStatus(db, line));
    const open = statuses.filter(s => s !== "cancelled" && s !== "out_of_stock");
    const status = (open.length ? open : statuses).sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b))[0] ?? order.status;
    return { ...order, status, origin: "server" as const };
  }).sort((a, b) => b.createdAt - a.createdAt);
}

export async function GET(req: NextRequest) {
  if (!authenticated(req)) return reply({ error: "Admin sign-in required." }, 401);
  try { return reply(shopOrders((await readCommerce()).data)); }
  catch (e) { if (isStorageError(e)) return reply({ error: "Order storage is temporarily unavailable." }, 503); throw e; }
}

/** { action: "cancel", id }: cancels a shop order that no courier has taken yet; its stock is released. */
export async function PATCH(req: NextRequest) {
  if (!authenticated(req)) return reply({ error: "Admin sign-in required." }, 401);
  if (!sameOrigin(req)) return reply({ error: "Invalid origin." }, 403);
  const raw = await req.text();
  if (raw.length > 2048) return reply({ error: "Request too large." }, 413);
  let b: { action?: unknown; id?: unknown };
  try { b = JSON.parse(raw); } catch { return reply({ error: "Invalid request." }, 400); }
  if (b?.action !== "cancel" || typeof b.id !== "string" || b.id.length > 200) return reply({ error: "Invalid request." }, 400);
  const id = b.id;
  try {
    await transact(db => {
      const order = browserOrders(db.orders.map(r => r.order), Date.now()).find(o => o.id === id);
      if (!order) throw new Conflict("Order not found.");
      const lines = fulfillmentLines(order);
      if (lines.some(line => db.dispatchRefs?.[line.id] || ["courier", "delivered", "returned"].includes(lineStatus(db, line))))
        throw new Conflict("A courier already has part of this order. Handle it from the courier screen.");
      const now = Date.now();
      for (const line of lines) {
        if (lineStatus(db, line) === "cancelled") continue;
        db.statuses[line.id] = "cancelled";
        db.events.push({ orderId: line.id, status: "cancelled", at: now, actor: "admin" });
      }
    });
    return reply({ ok: true });
  } catch (e) {
    if (e instanceof Conflict) return reply({ error: e.message }, 409);
    if (isStorageError(e)) return reply({ error: "Order storage is temporarily unavailable." }, 503);
    if (e instanceof Error && e.message.startsWith("Orders changed concurrently")) return reply({ error: e.message }, 409);
    throw e;
  }
}
