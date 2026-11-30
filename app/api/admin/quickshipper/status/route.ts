import { NextRequest, NextResponse } from "next/server";
import { authenticated, sameOrigin } from "@/lib/admin/auth";
import { transact, readCommerce } from "@/lib/commerce/store";
import { sandboxOrderStatus } from "@/lib/quickshipper/sandbox";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Refreshes the QuickShipper status and tracking link of one booked shipment. */
export async function POST(req: NextRequest) {
  const reply = (data: unknown, status: number) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
  if (!authenticated(req)) return reply({ error: "Admin sign-in required." }, 401);
  if (!sameOrigin(req)) return reply({ error: "Invalid origin." }, 403);
  let id: unknown; try { id = (JSON.parse(await req.text()) as { shipmentId?: unknown }).shipmentId; } catch { /* below */ }
  if (typeof id !== "string" || id.length > 100) return reply({ error: "Invalid request." }, 400);
  let booking;
  try { booking = (await readCommerce()).data.bookings?.[id]?.quickshipper; }
  catch { return reply({ error: "Order storage is temporarily unavailable." }, 503); }
  if (!booking) return reply({ error: "This shipment was not booked through QuickShipper." }, 404);
  try {
    const fresh = await sandboxOrderStatus(booking.orderId);
    await transact((db) => {
      const b = db.bookings?.[id]?.quickshipper;
      if (b) Object.assign(b, { status: fresh.status || b.status, trackingUrl: fresh.trackingUrl || b.trackingUrl, checkedAt: Date.now() });
    });
    return reply(fresh, 200);
  } catch (e) { return reply({ error: e instanceof Error ? e.message : "QuickShipper unavailable." }, 503); }
}
