import { createHash } from "node:crypto";
import type { Commerce } from "./store";
import { browserOrders } from "@/lib/marketplace";
import { fulfillmentLines } from "@/lib/fulfillment/lines";

/**
 * Courier jobs. Without `active`: parcels that are packed and not yet booked, grouped by
 * shop order, pickup address and service (one courier per group). With `active`: booked lines.
 */
export function dispatchQueue(db: Commerce, active=false) {
  const all=browserOrders(db.orders.map(s => s.order), Date.now()).flatMap(fulfillmentLines);
  const rows=all
    .filter(o => active ? Boolean(db.dispatchRefs?.[o.id]) : (db.statuses[o.id] ?? db.statuses[o.shopOrderId]) === "packed" && !db.dispatchRefs?.[o.id])
    .map(o => {
      const order=db.orders.find(r=>r.order.id===o.parentOrderId)!.order;
      const idx=order.items.findIndex(i=>i.key===o.lines[0].key);
      const before=order.items.slice(0,idx).reduce((v,i)=>v+i.unitPrice*i.quantity,0);
      const net=(gross:number)=>Math.round(gross*(order.subtotal-order.discount)/order.subtotal*100);
      const goods=(net(before+o.itemsTotal)-net(before))/100;
      return {shopOrderId:o.shopOrderId, parentOrderId:o.parentOrderId!, progress:db.progress?.[o.id]??{stage:"booked",attempts:0}, service:order.service, ref:db.dispatchRefs?.[o.id], goods, cashDue:order.payment==="cash"?goods:0, prepaidGoods:order.payment==="card"?goods:0, id:o.id, shop:o.sellerId, pickup:db.pickupByOrder?.[o.id] ?? db.pickupByOrder?.[o.shopOrderId] ?? "",
      customer:o.customer, phone:o.phone, address:o.address, product:o.lines[0].name.ka, quantity:o.lines[0].qty }; });
  if(active) return rows.map(row=>({...row,lineIds:[row.id]}));
  const groups=new Map<string, typeof rows>();
  for(const row of rows){
    if(!row.pickup) continue;
    const waiting=all.some(other=>{
      if(other.shopOrderId!==row.shopOrderId || db.dispatchRefs?.[other.id])return false;
      const status=db.statuses[other.id]??db.statuses[other.shopOrderId]??other.status;
      const pickup=db.pickupByOrder?.[other.id]??db.pickupByOrder?.[other.shopOrderId];
      return (status==="new"||status==="confirmed") && (!pickup || pickup===row.pickup);
    });
    if(waiting)continue;
    const key=JSON.stringify([row.shopOrderId,row.pickup,row.service]);
    const group=groups.get(key)??[];group.push(row);groups.set(key,group);
  }
  return [...groups.values()].map(group=>{
    const first=group[0],lineIds=group.map(row=>row.id).sort();
    const id="SHIP-"+createHash("sha256").update(JSON.stringify([first.pickup,first.service,lineIds])).digest("hex").slice(0,32);
    const cashDue=group.reduce((n,row)=>n+Math.round(row.cashDue*100),0)/100;
    return {...first,id,lineIds,cashDue,quantity:1,product:group.map(r=>r.quantity+" × "+r.product).join(", ")};
  });
}
