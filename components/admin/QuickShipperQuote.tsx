"use client";
import {useState} from "react";
import type {Offer} from "@/lib/quickshipper/sandbox";

export function QuickShipperQuote(){
 const [offers,setOffers]=useState<Offer[]>([]),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const field=(name:string,label:string,numeric=false)=><label className="grid gap-1 text-sm">{label}<input name={name} required type={numeric?"number":"text"} step={numeric?"any":undefined} className="rounded-lg border p-2"/></label>;
 return <details className="rounded-xl border p-4"><summary>QuickShipper · საცდელი ტარიფის შემოწმება</summary>
 <form className="mt-3 grid gap-3" onChange={()=>{setOffers([]);setMessage("");}} onSubmit={async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget);const num=(k:string)=>Number(f.get(k));
 const point=(k:string)=>({street:f.get(k+"Street"),latitude:num(k+"Lat"),longitude:num(k+"Lon")});
 setBusy(true);setOffers([]);setMessage("");
 try{const r=await fetch("/api/admin/quickshipper/quotes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({from:point("from"),to:point("to"),weight:num("weight"),width:num("width"),height:num("height"),length:num("length"),cash:f.has("cash")})});
 const data=await r.json();if(!r.ok)throw Error(data.error);setOffers(data.offers);if(!data.offers.length)setMessage("ამ მარშრუტზე შეთავაზება არ არის.");}
 catch(e){setMessage(e instanceof Error?e.message:"სერვისი მიუწვდომელია.");}finally{setBusy(false);}
 }}>
 <fieldset disabled={busy} className="grid gap-3">{(["from","to"] as const).map(k=><fieldset key={k} className="grid gap-2 sm:grid-cols-3"><legend>{k==="from"?"აღება · თბილისი":"მიტანა · თბილისი"}</legend>{field(k+"Street","ქუჩა და ნომერი")}{field(k+"Lat","განედი",true)}{field(k+"Lon","გრძედი",true)}</fieldset>)}
 <div className="grid gap-2 sm:grid-cols-4">{field("weight","წონა (კგ)",true)}{field("width","სიგანე (სმ)",true)}{field("height","სიმაღლე (სმ)",true)}{field("length","სიგრძე (სმ)",true)}</div>
 <label><input name="cash" type="checkbox"/> ნაღდი ანგარიშსწორება კურიერთან</label>
 <button className="rounded-xl border p-2">{busy?"იტვირთება…":"ტარიფების ნახვა"}</button></fieldset>
 </form><div aria-live="polite">{message}{offers.map(o=><p key={o.providerId+":"+o.feeId}>{o.provider} · {o.speed} · {o.amount} {o.currency}</p>)}</div></details>;
}
