import { NextRequest, NextResponse } from "next/server";
import { authenticated, sameOrigin } from "@/lib/admin/auth";
import { isStorageError, readCommerce, transact } from "@/lib/commerce/store";
import { dispatchQueue } from "@/lib/commerce/dispatch";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store" };
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers });
/** A QuickShipper request younger than this is still in flight; see lib/quickshipper/booking.ts. */
const SENDING_TIMEOUT = 90_000;

class Conflict extends Error {}

export async function GET(req: NextRequest) {
  if (!authenticated(req)) return reply({ error: "Admin sign-in required." }, 401);
  try {
    const db = (await readCommerce()).data;
    const active = req.nextUrl.searchParams.get("active") === "1";
    const bookingOf = (lineId: string) => Object.entries(db.bookings ?? {}).find(([, b]) => b.lineIds.includes(lineId));
    const jobs = dispatchQueue(db, active).map(job => {
      if (!active) return { ...job, pickupPoint: db.pickupCoords?.[job.pickup], courierRequest: db.courierRequests?.[job.id] };
      const booking = bookingOf(job.id);
      return { ...job, quickshipper: booking?.[1].quickshipper, shipmentId: booking?.[0] };
    });
    return reply(jobs);
  } catch (e) {
    if (isStorageError(e)) return reply({ error: "Order storage is temporarily unavailable." }, 503);
    throw e;
  }
}

/**
 * Two kinds of change:
 * - { id, expectedStage, action }: delivery outcome for one booked line.
 * - { id, pickup, ref }: a courier booked outside QuickShipper, recorded by hand.
 */
export async function PATCH(req: NextRequest) {
  if (!authenticated(req)) return reply({ error: "Admin sign-in required." }, 401);
  if (!sameOrigin(req)) return reply({ error: "Invalid origin." }, 403);
  const raw = await req.text();
  if (raw.length > 4096) return reply({ error: "Request too large." }, 413);
  let b: Record<string, unknown>;
  try { b = JSON.parse(raw); } catch { return reply({ error: "Invalid request." }, 400); }
  if (!b || typeof b !== "object" || typeof b.id !== "string" || b.id.length > 200) return reply({ error: "Invalid request." }, 400);
  const id = b.id;

  try {
    if (typeof b.action === "string") {
      const action = b.action;
      await transact(db => {
        const row = dispatchQueue(db, true).find(o => o.id === id);
        if (!row || row.progress.stage !== b.expectedStage) throw new Conflict("The shipment changed. Refresh and try again.");
        let { stage, attempts } = row.progress;
        const onRoute = stage === "booked" || stage === "retry";
        if (onRoute && (action === "absent" || action === "refused")) { attempts++; stage = attempts >= 2 ? "returning" : "retry"; }
        else if ((onRoute || stage === "review") && action === "delivered") { stage = "delivered"; db.statuses[row.id] = "delivered"; }
        else if (onRoute && action === "incident") stage = "review";
        else if (stage === "review" && action === "return") stage = "returning";
        else if (stage === "returning" && action === "received") { stage = "returned"; db.statuses[row.id] = "returned"; }
        else throw new Conflict("This action is not possible at the current stage.");
        db.progress ??= {};
        db.progress[row.id] = { stage, attempts, refundDue: stage === "returned" ? row.prepaidGoods : undefined };
        db.events.push({ orderId: row.id, status: db.statuses[row.id] ?? "courier", at: Date.now(), actor: "operator/" + action });
      });
      return reply({ ok: true });
    }

    const reference = typeof b.ref === "string" ? b.ref.trim() : "";
    if (!reference || reference.length > 150 || typeof b.pickup !== "string") return reply({ error: "Enter the booking reference." }, 400);
    await transact(db => {
      const previous = db.bookings?.[id];
      if (previous && previous.reference === reference && previous.pickup === b.pickup) return; // repeated submit
      if (Object.values(db.dispatchRefs ?? {}).includes(reference)) throw new Conflict("This reference is already assigned to another shipment.");
      const pending = db.courierRequests?.[id];
      if (pending?.state === "sending" && Date.now() - pending.at < SENDING_TIMEOUT) throw new Conflict("A QuickShipper booking for this shipment is in progress. Wait a minute and refresh.");
      const row = dispatchQueue(db).find(o => o.id === id && o.pickup === b.pickup);
      if (!row) throw new Conflict("The queue changed. Refresh and try again.");
      db.bookings ??= {};
      db.bookings[row.id] = { reference, pickup: row.pickup, lineIds: row.lineIds, bookedAt: Date.now() };
      db.dispatchRefs ??= {}; db.progress ??= {};
      for (const line of row.lineIds) {
        db.dispatchRefs[line] = reference;
        db.progress[line] = { stage: "booked", attempts: 0 };
        db.statuses[line] = "courier";
        db.events.push({ orderId: line, status: "courier", at: Date.now(), actor: "operator/manual-booking" });
      }
      delete db.courierRequests?.[id];
    });
    return reply({ ok: true });
  } catch (e) {
    if (e instanceof Conflict) return reply({ error: e.message }, 409);
    if (isStorageError(e)) return reply({ error: "Order storage is temporarily unavailable. Refresh before trying again." }, 503);
    if (e instanceof Error && e.message.startsWith("Orders changed concurrently")) return reply({ error: e.message }, 409);
    throw e;
  }
}
