import { getDistrict } from "./delivery";
import { formatPrice } from "./format";
import type { MarketOrder } from "./marketplace";

/**
 * Sale notifications sent to a shop when one of its products sells.
 * In this demo they are only shown on the seller board, not sent: real email
 * and SMS delivery needs a provider connected on the server.
 */

export type SaleMessage = { sms: string; email: { subject: string; body: string } };

export function saleMessage(o: MarketOrder, shopName: string): SaleMessage {
  const items = o.lines.map((l) => `${l.qty}× ${l.name.ka}`).join(", ");
  const total = formatPrice(o.itemsTotal, "ka");
  const district = getDistrict(o.districtId).name.ka;
  const pay = o.payment === "card" ? "ბარათით გადახდილი" : "ნაღდი, კურიერთან";
  return {
    sms: `თბილისი მარკეტი: გაიყიდა ${items} (${total}). შეკვეთა ${o.id}, ${district}. დაადასტურეთ: tbilisi-market.netlify.app/store/orders`,
    email: {
      subject: `ახალი გაყიდვა: ${o.id} · ${total}`,
      body: [
        `გამარჯობა, ${shopName}!`,
        ``,
        `თქვენი პროდუქტი გაიყიდა თბილისი მარკეტზე.`,
        ``,
        ...o.lines.map((l) => `• ${l.qty} × ${l.name.ka} — ${formatPrice(l.qty * l.unitPrice, "ka")}`),
        ``,
        `შეკვეთა: ${o.id}`,
        `ჯამი: ${total} (${pay})`,
        `მიტანა: ${district}`,
        ``,
        `გთხოვთ, დაადასტუროთ შეკვეთა და შეფუთოთ კურიერის მოსვლამდე:`,
        `https://tbilisi-market.netlify.app/store/orders`,
      ].join("\n"),
    },
  };
}
