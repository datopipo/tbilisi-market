"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { preparationErrors } from "@/lib/fulfillment/shipment";
import type { MarketOrder } from "@/lib/marketplace";
import { useSellerBoard } from "./StoreShell";
import { btnPrimary, input } from "./ui";

export function PrepareShipment({ order }: { order: MarketOrder }) {
  const { seller, state, update, sharedCommerce } = useSellerBoard();
  const { tx } = useStore();
  const saved = state.shipments[order.id];
  const [count, setCount] = useState(String(saved?.parcel.count ?? 1));
  const [weight, setWeight] = useState(saved ? String(saved.parcel.weightKg) : "");
  const [notes, setNotes] = useState(saved?.parcel.notes ?? "");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const pickup = { pickupAddress: seller.settings.pickupAddress, pickupContact: seller.settings.pickupContact, phone: seller.settings.phone, pickupHours: seller.settings.pickupHours };
  async function prepare() {
    const parcel = { count: Number(count), weightKg: Number(weight), notes: notes.trim() };
    const errors = preparationErrors(pickup, parcel);
    if (errors.length) {
      setError(tx("შეავსეთ აღების მისამართი, კონტაქტი და ამანათის სწორი რაოდენობა/წონა.", "Complete pickup settings and enter a valid parcel count and total weight."));
      return;
    }
    const updated = await update((s) => {
      // Recheck the stored status to avoid advancing an order cancelled in another tab.
      const status = s.orderStatus[order.id] ?? order.status;
      if (status !== "confirmed" && status !== "packed") return s;
      return { ...s, orderStatus: { ...s.orderStatus, [order.id]: "packed" }, shipments: { ...s.shipments, [order.id]: {
        provider: "quickshipper", status: "awaiting_integration", preparedAt: Date.now(), pickup, parcel,
      } } };
    });
    if (!updated) return;
    setError("");
    setEditing(false);
  }
  return (
    <section className="mt-4 space-y-3 rounded-xl border border-line bg-paper-2 p-4" aria-label={tx("ამანათის მომზადება", "Parcel preparation")}>
      <h3 className="font-semibold">QuickShipper · {tx("კურიერის აყვანა", "Courier pickup")}</h3>
      <p className="text-sm text-ink-2">{saved?.pickup.pickupAddress || pickup.pickupAddress || tx("აღების მისამართი არ არის მითითებული", "Pickup address is missing")}</p>
      {(!saved || editing) && <>
        <Link href="/store/settings" className="text-sm text-azul underline">{tx("აღების პარამეტრები", "Edit pickup settings")}</Link>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">{tx("ამანათების რაოდენობა", "Parcel count")}<input className={input} type="number" min="1" max="100" step="1" value={count} onChange={(e) => setCount(e.target.value)} /></label>
          <label className="text-sm">{tx("ჯამური წონა (კგ)", "Total weight (kg)")}<input className={input} type="number" min="0.01" max="1000" step="0.01" value={weight} onChange={(e) => setWeight(e.target.value)} /></label>
        </div>
        <label className="block text-sm">{tx("ამანათის შენიშვნები", "Handling notes")}<textarea className={input} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        {error && <p role="alert" className="text-sm text-carmine">{error}</p>}
        <button type="button" className={btnPrimary} onClick={prepare}>{tx("მზადაა ასაღებად", "Mark ready for pickup")}</button>
      </>}
      {saved && !editing && <button type="button" onClick={() => setEditing(true)} className="text-sm text-azul underline">{tx("ამანათის შესწორება", "Edit parcel details")}</button>}
      {saved && <p className="text-sm">{saved.parcel.count} {tx("ამანათი", "parcel(s)")} · {saved.parcel.weightKg} kg{saved.parcel.notes && ` · ${saved.parcel.notes}`}</p>}
      <p className="text-sm text-ochre-700">{sharedCommerce ? tx("QuickShipper ჯერ არ არის დაკავშირებული. მონაცემები სერვერზე ინახება; კურიერი არ დაჯავშნილა.", "QuickShipper is not connected. Details are saved on the server; no courier has been booked.") : tx("QuickShipper ჯერ არ არის დაკავშირებული. მონაცემები ინახება მხოლოდ ამ ბრაუზერში; კურიერი არ არის დაჯავშნილი.", "QuickShipper is not connected. Details are saved only in this browser; no courier has been booked.")}</p>
      {saved && <button type="button" disabled className={btnPrimary}>{tx("კურიერის დაჯავშნა მიუწვდომელია", "Courier booking unavailable")}</button>}
    </section>
  );
}
