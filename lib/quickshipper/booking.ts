import { dispatchQueue } from "@/lib/commerce/dispatch";
import type { Commerce } from "@/lib/commerce/store";
import { getSeller } from "@/lib/marketplace";
import { getDistrict } from "@/lib/delivery";
import { BookingError, createSandboxOrder, findSandboxOrder, type Booked, type CreateRequest } from "./sandbox";

/** What the operator fills in on the dispatch screen for one shipment. */
export type BookingInput = {
  shipmentId: string;
  pickup: string;
  providerId: number;
  feeId: string;
  pickupPoint: { latitude: number; longitude: number };
  dropOffPoint: { latitude: number; longitude: number };
  parcel: { weight: number; width: number; height: number; length: number };
  /** Set only after the operator checked the QuickShipper dashboard following an unclear answer. */
  confirmNotBooked?: boolean;
};

export type BookingDeps = {
  read: () => Promise<{ data: Commerce }>;
  transact: <T>(fn: (db: Commerce) => T) => Promise<T>;
  fetcher?: typeof fetch;
  now?: () => number;
};

export type BookingResult =
  | { ok: true; reference: string; booking: Booked; recovered: boolean }
  | { ok: false; code: "invalid" | "gone" | "busy" | "check" | "rejected" | "unknown"; message: string };

/** Requests still "sending" after this long are treated as unclear. */
const SENDING_TIMEOUT = 90_000;
const inTbilisi = (p: { latitude: number; longitude: number }) =>
  Number.isFinite(p?.latitude) && Number.isFinite(p?.longitude) && p.latitude >= 41.6 && p.latitude <= 41.87 && p.longitude >= 44.6 && p.longitude <= 45.1;

export function validBooking(v: unknown): v is BookingInput {
  if (!v || typeof v !== "object") return false;
  const b = v as BookingInput;
  const dims = b.parcel && [b.parcel.weight, b.parcel.width, b.parcel.height, b.parcel.length];
  return typeof b.shipmentId === "string" && /^SHIP-[a-f0-9]{32}$/.test(b.shipmentId) && typeof b.pickup === "string" && b.pickup.length > 0 && b.pickup.length <= 300
    && Number.isSafeInteger(b.providerId) && b.providerId > 0 && typeof b.feeId === "string" && b.feeId.length > 0 && b.feeId.length <= 100
    && inTbilisi(b.pickupPoint) && inTbilisi(b.dropOffPoint)
    && Array.isArray(dims) && dims.every((n) => Number.isFinite(n) && n > 0) && b.parcel.weight <= 1000 && [b.parcel.width, b.parcel.height, b.parcel.length].every((n) => n <= 400)
    && (b.confirmNotBooked === undefined || typeof b.confirmNotBooked === "boolean");
}

const reference = (b: Booked) => "QS-" + b.orderId;

/** Marks the shipment's lines as booked; the same bookkeeping as a hand-entered reference. */
function record(db: Commerce, input: BookingInput, lineIds: string[], booked: Booked, now: number) {
  const ref = reference(booked);
  db.bookings ??= {}; db.dispatchRefs ??= {}; db.progress ??= {}; db.pickupCoords ??= {};
  db.bookings[input.shipmentId] = { reference: ref, pickup: input.pickup, lineIds, bookedAt: now, quickshipper: { ...booked, checkedAt: now } };
  for (const id of lineIds) { db.dispatchRefs[id] = ref; db.progress[id] = { stage: "booked", attempts: 0 }; db.statuses[id] = "courier"; }
  db.pickupCoords[input.pickup] = input.pickupPoint;
  delete db.courierRequests?.[input.shipmentId];
  db.events.push({ orderId: input.shipmentId, status: "courier", at: now, actor: "quickshipper/" + ref });
}

export async function bookShipment(input: BookingInput, deps: BookingDeps): Promise<BookingResult> {
  const now = deps.now ?? Date.now;
  const fetcher = deps.fetcher ?? fetch;

  // 1. Claim the shipment so two operators (or a double click) cannot book it twice.
  type Claim = { kind: "booked"; ref: string; booked: Booked } | { kind: "busy" } | { kind: "gone" }
    | { kind: "go"; job: ReturnType<typeof dispatchQueue>[number]; db: Commerce; reconcile: boolean };
  const claim = await deps.transact<Claim>((db) => {
    const existing = db.bookings?.[input.shipmentId];
    if (existing?.quickshipper) return { kind: "booked", ref: existing.reference, booked: existing.quickshipper };
    const job = dispatchQueue(db).find((j) => j.id === input.shipmentId && j.pickup === input.pickup);
    if (!job) return { kind: "gone" };
    const pending = db.courierRequests?.[input.shipmentId];
    if (pending?.state === "sending" && now() - pending.at < SENDING_TIMEOUT) return { kind: "busy" };
    // An earlier request had no clear answer: look it up before sending another one,
    // unless the operator has checked the dashboard and confirmed nothing was booked.
    const reconcile = Boolean(pending) && !input.confirmNotBooked;
    db.courierRequests ??= {};
    db.courierRequests[input.shipmentId] = { state: "sending", at: now() };
    return { kind: "go", job, db: structuredClone(db), reconcile };
  });
  if (claim.kind === "booked") return { ok: true, reference: claim.ref, booking: claim.booked, recovered: true };
  if (claim.kind === "busy") return { ok: false, code: "busy", message: "This shipment is already being booked. Wait a minute and refresh." };
  if (claim.kind === "gone") return { ok: false, code: "gone", message: "The shipment is no longer waiting for a courier. Refresh the queue." };
  const { job, db } = claim;

  const settle = (state: "unknown" | null, message?: string) => deps.transact((d) => {
    if (state) { d.courierRequests ??= {}; d.courierRequests[input.shipmentId] = { state, at: now(), message }; }
    else delete d.courierRequests?.[input.shipmentId];
  });

  // 2. After an unclear answer, find out whether that booking exists.
  if (claim.reconcile) {
    let found: Booked | null;
    try { found = await findSandboxOrder(input.shipmentId, fetcher); }
    catch (e) {
      const message = (e instanceof Error ? e.message : "QuickShipper lookup failed.") + " Check the QuickShipper dashboard, then confirm the shipment was not booked to try again.";
      await settle("unknown", message);
      return { ok: false, code: "check", message };
    }
    if (found) {
      await deps.transact((d) => record(d, input, job.lineIds, found!, now()));
      return { ok: true, reference: reference(found), booking: found, recovered: true };
    }
    const message = "QuickShipper does not list a booking for this shipment yet. Check the QuickShipper dashboard; if there is none, confirm and book again.";
    await settle("unknown", message);
    return { ok: false, code: "check", message };
  }

  // 3. Build the request from stored order data, not from the browser.
  const order = db.orders.find((o) => o.order.id === job.parentOrderId)?.order;
  const seller = getSeller(job.shop);
  const shop = db.shops[job.shop] ?? {};
  const a = job.address as Record<string, string>;
  const dropAddress = [getDistrict(a.districtId)?.name.ka, a.street, a.building].filter(Boolean).join(", ");
  const dropComment = [a.apartment && `ბინა ${a.apartment}`, a.floor && `სართული ${a.floor}`, a.instructions].filter(Boolean).join("; ");
  const request: CreateRequest = {
    shipmentId: input.shipmentId,
    pickup: { address: input.pickup, comment: shop.pickupHours ? `აღება ${shop.pickupHours}` : "", name: shop.pickupContact || seller?.owner || job.shop, phone: shop.phone || seller?.phone || "", ...input.pickupPoint },
    dropOff: { address: dropAddress, comment: dropComment, name: order?.contact.name || job.customer, phone: order?.contact.phone || job.phone, ...input.dropOffPoint },
    providerId: input.providerId, feeId: input.feeId, parcel: input.parcel,
    goodsValue: job.goods, cashDue: job.cashDue, comment: `თბილისი მარკეტი ${job.shopOrderId}: ${job.product}`.slice(0, 250),
  };

  // 4. Send once. Only a clear refusal releases the claim for another try.
  try {
    const booked = await createSandboxOrder(request, fetcher);
    await deps.transact((d) => record(d, input, job.lineIds, booked, now()));
    return { ok: true, reference: reference(booked), booking: booked, recovered: false };
  } catch (e) {
    const err = e instanceof BookingError ? e : new BookingError("QuickShipper booking failed unexpectedly.", "unknown");
    if (err.outcome === "rejected") { await settle(null); return { ok: false, code: "rejected", message: err.message }; }
    await settle("unknown", err.message);
    return { ok: false, code: "unknown", message: err.message + " Booking again will first check whether this one went through." };
  }
}
