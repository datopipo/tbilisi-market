import { NextRequest, NextResponse } from "next/server";
import { authenticated, sameOrigin } from "@/lib/admin/auth";
import { readCommerce, transact } from "@/lib/commerce/store";
import { bookShipment, validBooking } from "@/lib/quickshipper/booking";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUS = { invalid: 400, gone: 409, busy: 409, check: 409, rejected: 422, unknown: 502 } as const;

/** Books a courier for one packed shipment through the QuickShipper sandbox. */
export async function POST(req: NextRequest) {
  const reply = (data: unknown, status: number) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
  if (!authenticated(req)) return reply({ error: "Admin sign-in required." }, 401);
  if (!sameOrigin(req)) return reply({ error: "Invalid origin." }, 403);
  const raw = await req.text();
  if (raw.length > 4096) return reply({ error: "Request too large." }, 413);
  let body: unknown; try { body = JSON.parse(raw); } catch { return reply({ error: "Invalid booking request." }, 400); }
  if (!validBooking(body)) return reply({ code: "invalid", error: "Check the provider, both map points inside Tbilisi and the parcel size." }, 400);
  try {
    const result = await bookShipment(body, { read: readCommerce, transact });
    return result.ok ? reply(result, 200) : reply({ code: result.code, error: result.message }, STATUS[result.code]);
  } catch {
    return reply({ code: "unknown", error: "Order storage is unavailable. Refresh before booking again." }, 503);
  }
}
