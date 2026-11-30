import type { MarketOrder } from "@/lib/marketplace";

/** Positions refer to the immutable purchase snapshot, including each selected variant. */
export function fulfillmentLines(order: MarketOrder) {
  return order.lines.map((line, index) => ({
    ...order, id: order.id + "/L" + (index + 1), shopOrderId: order.id,
    lines: [line], itemsTotal: line.unitPrice * line.qty, delivery: index === 0 ? order.delivery : 0,
  }));
}
