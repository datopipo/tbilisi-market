"use client";
import { fulfillmentLines } from "@/lib/fulfillment/lines";
import { useCallback, useEffect, useRef, useState } from "react";
import { useVisiblePolling } from "@/components/hooks/useVisiblePolling";
import { useStore } from "@/components/providers/StoreProvider";
import type { useMarket } from "@/components/market/useMarket";
import type { MarketOrder } from "@/lib/marketplace";
import { input, btnPrimary, btnSecondary, StatusPill, EmptyState, shortDate, clock } from "./ui";

type Row = Pick<MarketOrder, "id" | "createdAt" | "status"> & { shopOrderId?: string; lines: Pick<MarketOrder["lines"][number], "productId" | "name" | "sku">[]; pickup?: string; courierRef?: string };
type Choice = "confirmed" | "packed" | "out_of_stock";
const choices: Record<Choice,string> = { confirmed: "დამუშავებაშია", packed: "მზად არის გასატანად", out_of_stock: "არ არის მარაგში" };
type Board = ReturnType<typeof useMarket>;

export function SellerOrdersOnly({ sellerId, market }: { sellerId: string; market: Board }) {
  const [rows,setRows] = useState<Row[]>([]);
  const [locations,setLocations] = useState<string[]>([]);
  const [draft,setDraft] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const key = "tm:pickup:"+sellerId;
  const { showToast } = useStore();
  const known = useRef<Set<string> | null>(null);
  const refresh = useCallback(async () => {
    if (!market.sharedCommerce) {
      setLocations(JSON.parse(localStorage.getItem(key) ?? "[]"));
      return;
    }
    const response = await fetch("/api/commerce/seller", {cache:"no-store"});
    if (!response.ok) { setRows([]); throw new Error("შეკვეთები ვერ ჩაიტვირთა."); }
    const data = await response.json();
    const sorted: Row[] = data.orders.sort((a:Row,b:Row)=>b.createdAt-a.createdAt);
    // New-sale alert: orders that appear after the first load, while the board is open.
    const fresh = known.current ? sorted.filter(o => o.status === "new" && !known.current!.has(o.id)) : [];
    known.current = new Set([...(known.current ?? []), ...sorted.map(o => o.id)]);
    for (const o of fresh.slice(0, 3)) showToast({ message: `ახალი შეკვეთა ${o.shopOrderId ?? o.id}: ${o.lines.map(l => l.name.ka).join(", ")}` });
    if (fresh.length > 3) showToast({ message: `კიდევ ${fresh.length - 3} ახალი შეკვეთა.` });
    setRows(sorted); setLocations(data.locations);
  }, [key,market.sharedCommerce,showToast]);
  // Unconfirmed orders in the tab title, so a board left in a background tab still shows new sales.
  const waiting = rows.filter(o => o.status === "new").length;
  useEffect(() => {
    if (!market.sharedCommerce) return;
    const base = document.title.replace(/^\(\d+\) /, "");
    document.title = waiting ? `(${waiting}) ${base}` : base;
    return () => { document.title = document.title.replace(/^\(\d+\) /, ""); };
  }, [waiting, market.sharedCommerce]);
  useVisiblePolling(()=>refresh().then(()=>setError("")).catch(e=>setError(e instanceof Error?e.message:"შეკვეთები ვერ ჩაიტვირთა.")),15000,true,market.sharedCommerce,60000);
  async function save(body: Record<string,unknown>) {
    setError(""); setBusy(true);
    try {
      if (market.sharedCommerce) {
        const r = await fetch("/api/commerce/seller",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
        if (!r.ok) throw new Error((await r.json()).error);
      } else if (body.action==="addLocation") {
        localStorage.setItem(key, JSON.stringify([...new Set([...locations,String(body.address)])]));
      } else {
        const id=String(body.orderId);
        localStorage.setItem(key+":"+id,String(body.pickup));
        await market.update(s=>({...s,orderStatus:{...s.orderStatus,[id]:body.status as Choice}}));
      }
      await refresh(); return true;
    } catch(e) { setError(e instanceof Error?e.message:"ცვლილება ვერ შეინახა."); return false; }
    finally {setBusy(false);}
  }
  const list = market.sharedCommerce ? rows : market.orders.filter(o=>o.sellerId===sellerId).flatMap(fulfillmentLines).map(o=>({...o,status:market.state.orderStatus[o.id] ?? o.status})).filter(o=> (o.status==="new" || o.status in choices)).map(o=>({...o,pickup:localStorage.getItem(key+":"+o.id) || ""}));
  const open = list.filter(o => o.status === "new").length;
  return <>
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">შეკვეთები</h1>
        <p className="mt-1 text-ink-2">{open ? `${open} ახალი შეკვეთა ელოდება დადასტურებას.` : "ახალი შეკვეთა არ არის."} შეკვეთები ავტომატურად განახლდება.</p>
      </div>
    </div>
    <details className="mb-5 rounded-2xl border border-line bg-card px-4" open={!locations.length}>
      <summary className="flex min-h-12 cursor-pointer items-center font-medium">გატანის მისამართები ({locations.length})</summary>
      {locations.length > 0 && <ul className="mb-3 grid gap-1 text-sm text-ink-2">{locations.map(l => <li key={l}>{l}</li>)}</ul>}
      {!locations.length && <p className="mb-3 text-sm text-ink-2">დაამატეთ მისამართი, საიდანაც კურიერი შეკვეთებს აიღებს. მის გარეშე შეკვეთას ვერ დაადასტურებთ.</p>}
      <form className="mb-4 flex flex-wrap items-end gap-2" onSubmit={async e=>{e.preventDefault();if(await save({action:"addLocation",address:draft.trim()}))setDraft("");}}>
        <label className="grid min-w-0 flex-1 basis-64 gap-1 text-sm font-medium">ფილიალის ან საწყობის სრული მისამართი<input className={input} required minLength={5} maxLength={240} value={draft} placeholder="თბილისი, ვაჟა-ფშაველას გამზ. 10" onChange={e=>setDraft(e.target.value)} /></label><button className={btnSecondary} disabled={busy || draft.trim().length<5}>დამატება</button>
      </form></details>
    {error && <p role="alert" className="mb-4 rounded-xl border border-carmine/30 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
    {!list.length && <EmptyState title="შეკვეთები არ არის" text="ახალი შეკვეთა აქ გამოჩნდება, როგორც კი მყიდველი შეუკვეთავს." />}
    {list.map(o=><OrderRow key={o.id+o.status+(o.pickup??"")} order={o} locations={locations} busy={busy} save={save}/>)}
  </>;
}
function OrderRow({order:o,locations,busy,save}:{order:Row;locations:string[];busy:boolean;save:(b:Record<string,unknown>)=>Promise<boolean>}) {
  const {lang}=useStore();
  const [pickup,setPickup]=useState(o.pickup??"");
  const [status,setStatus]=useState<Choice>(o.status==="new"?"confirmed":o.status as Choice);
  const needsPickup = status!=="out_of_stock" && !pickup;
  const unchanged = o.status===status && (o.pickup??"")===pickup;
  const hint = `${o.id}-hint`;
  if (o.status === "courier") return <article className="mb-3 grid gap-2 rounded-2xl border border-line bg-card p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0 break-words"><p className="font-semibold">{o.shopOrderId ?? o.id}</p><p className="text-sm text-ink-3">{shortDate(o.createdAt,"ka")}, {clock(o.createdAt)}</p></div>
      <StatusPill status={o.status} />
    </div>
    {o.lines.map((l,i)=><p key={i} className="break-words">{l.name[lang]} <span className="text-sm text-ink-3">· {l.sku || l.productId}</span></p>)}
    <p className="text-sm text-ink-2">გადაეცა კურიერს{o.pickup ? ` · ${o.pickup}` : ""}{o.courierRef ? ` · ჯავშანი ${o.courierRef}` : ""}. ცვლილება აღარ არის საჭირო.</p>
  </article>;
  return <article className="mb-3 grid gap-3 rounded-2xl border border-line bg-card p-4 shadow-card sm:grid-cols-2 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-2 sm:col-span-2">
      <div className="min-w-0 break-words"><p className="font-semibold">{o.shopOrderId ?? o.id}</p><p className="text-sm text-ink-3">{shortDate(o.createdAt,"ka")}, {clock(o.createdAt)}</p></div>
      <StatusPill status={o.status} />
    </div>
    <div className="sm:col-span-2">{o.lines.map((l,i)=><p key={i} className="break-words">{l.name[lang]} <span className="text-sm text-ink-3">· {l.sku || l.productId}</span></p>)}</div>
    <label className="grid gap-1 text-sm font-medium">გატანის მისამართი<select className={input} value={pickup} onChange={e=>setPickup(e.target.value)}><option value="">აირჩიეთ ფილიალი ან საწყობი</option>{locations.map(l=><option key={l}>{l}</option>)}</select></label>
    <label className="grid gap-1 text-sm font-medium">ახალი სტატუსი<select className={input} value={status} onChange={e=>setStatus(e.target.value as Choice)}>{Object.entries(choices).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
      <button className={btnPrimary} aria-describedby={needsPickup||unchanged?hint:undefined} disabled={busy || needsPickup || unchanged} onClick={()=>save({action:"setStatus",orderId:o.id,expectedStatus:o.status,status,pickup})}>შენახვა</button>
      {(needsPickup||unchanged) && <p id={hint} className="text-sm text-ink-3">{needsPickup ? (locations.length ? "ჯერ აირჩიეთ გატანის მისამართი." : "ჯერ დაამატეთ გატანის მისამართი ზემოთ.") : "აირჩიეთ ახალი სტატუსი ან მისამართი."}</p>}
    </div>
  </article>;
}
