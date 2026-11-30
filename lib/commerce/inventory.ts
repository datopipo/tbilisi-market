import { browserOrders } from "@/lib/marketplace";
import { fulfillmentLines } from "@/lib/fulfillment/lines";
import type { Commerce } from "./store";

/** Booked and sold goods remain unavailable until a physical return is recorded. */
export function inventoryLines(db:Commerce) {
  return browserOrders(db.orders.map(r=>r.order),Date.now()).flatMap(fulfillmentLines).map(row=>{
    const status=db.statuses[row.id] ?? db.statuses[row.shopOrderId] ?? row.status;
    const state=status==="returned"?"returned":status==="cancelled"||status==="out_of_stock"?"released":
      status==="delivered"?"sold":db.dispatchRefs?.[row.id]?"booked":"reserved";
    const line=row.lines[0];
    return {lineId:row.id,productId:line.productId,sku:line.sku,variant:line.variant,
      pickup:db.pickupByOrder?.[row.id]??db.pickupByOrder?.[row.shopOrderId],quantity:line.qty,state};
  });
}
export function committedStock(db:Commerce) {
  const totals=new Map<string,number>();
  for(const line of inventoryLines(db)) if(line.state!=="returned" && line.state!=="released")
    totals.set(line.productId,(totals.get(line.productId)??0)+line.quantity);
  return totals;
}
