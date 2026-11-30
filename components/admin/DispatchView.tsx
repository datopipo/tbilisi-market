"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getDistrict } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { getSeller } from "@/lib/marketplace";
import type { Offer } from "@/lib/quickshipper/sandbox";
import s from "./admin.module.css";
import { useVisiblePolling } from "@/components/hooks/useVisiblePolling";

type Point = { latitude: number; longitude: number };
type Progress = { stage: string; attempts: number; refundDue?: number };
type Job = {
  id: string; shop: string; pickup: string; customer: string; phone: string; address: Record<string, string>;
  product: string; quantity: number; cashDue: number; goods: number; service?: string; shopOrderId: string;
  ref?: string; progress: Progress; lineIds: string[];
  pickupPoint?: Point; courierRequest?: { state: "sending" | "unknown"; at: number; message?: string };
  quickshipper?: { orderId: number; status: string; trackingUrl: string; fee: number; providerName: string; checkedAt: number }; shipmentId?: string;
};

const ERR: Record<string, string> = {
  invalid: "შეამოწმეთ კურიერი, ორივე წერტილი (თბილისის ფარგლებში) და ამანათის ზომები.",
  gone: "გზავნილი აღარ ელოდება კურიერს. განაახლეთ რიგი.",
  busy: "ეს გზავნილი უკვე იჯავშნება. დაელოდეთ წუთს და განაახლეთ.",
  check: "QuickShipper-ის პასუხი გაურკვეველი იყო. შეამოწმეთ QuickShipper-ის პანელი; თუ ჯავშანი არ არის, მონიშნეთ ქვემოთ და სცადეთ თავიდან.",
  unknown: "QuickShipper-მა დროულად არ უპასუხა — კურიერი შეიძლება დაჯავშნილია. თავიდან ცდისას ჯერ შევამოწმებთ, გავიდა თუ არა ჯავშანი.",
};
/** QuickShipper status codes shown in Georgian; unknown codes are shown as sent. */
const QS_STATUS: Record<string, string> = {
  New: "ახალი", Pending: "მოლოდინში", Accepted: "მიღებულია", ReadyForPickup: "აღებისთვის მზადაა", CourierAssigned: "კურიერი დანიშნულია",
  PickedUp: "კურიერმა აიღო", OnTheWay: "გზაშია", InProgress: "გზაშია", Delivered: "ჩაბარდა", Canceled: "გაუქმდა", Cancelled: "გაუქმდა", Returned: "დაბრუნდა", Failed: "ვერ ჩაბარდა",
};
const STAGE: Record<string, string> = { booked: "კურიერი დაჯავშნილია", retry: "ხელახალი მიტანა", returning: "ბრუნდება გამყიდველთან", returned: "დაბრუნდა", delivered: "ჩაბარდა", review: "საჭიროებს განხილვას" };

/** "41.7151, 44.8271" (as copied from a map) → point. */
function parsePoint(v: string): Point | null {
  const m = v.trim().match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (!m) return null;
  const p = { latitude: Number(m[1]), longitude: Number(m[2]) };
  return p.latitude >= 41.6 && p.latitude <= 41.87 && p.longitude >= 44.6 && p.longitude <= 45.1 ? p : null;
}
const pointText = (p?: Point) => (p ? `${p.latitude}, ${p.longitude}` : "");
const addressText = (a: Record<string, string>) => [getDistrict(a.districtId)?.name.ka, a.street, a.building, a.apartment && `ბ. ${a.apartment}`].filter(Boolean).join(", ");
const shopName = (id: string) => getSeller(id)?.name.ka ?? id;

/** Never throws: a network failure comes back as status 0 so buttons and lists cannot get stuck. */
async function send(url: string, method: string, body?: unknown): Promise<{ ok: boolean; status: number; data: any }> {
  try {
    const r = await fetch(url, { method, cache: "no-store", headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "კავშირი ვერ დამყარდა. შეამოწმეთ ინტერნეტი." } };
  }
}

export function DispatchView() {
  const [tab, setTab] = useState<"queue" | "booked">("queue");
  const [rows, setRows] = useState<Job[] | null>(null);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    const r = await send("/api/admin/dispatch?active=" + (tab === "booked" ? 1 : 0), "GET");
    // Keep the last list on a failed refresh; an empty list would look like "nothing to send".
    if (!r.ok) { setRows(prev => prev ?? []); setError(r.status === 401 ? "სესია ამოიწურა. შედით თავიდან." : r.status === 503 ? "შეკვეთების საცავი დროებით მიუწვდომელია. სცადეთ ცოტა ხანში." : "რიგი ვერ ჩაიტვირთა. სცადეთ თავიდან."); return; }
    setRows(r.data as Job[]); setError("");
  }, [tab]);
  useEffect(() => { setRows(null); }, [tab]);
  useVisiblePolling(refresh, 15000, true, tab);

  return (
    <section className={s.panel}>
      <div className={s.panelHeading}>
        <div><h2>კურიერები <span className={s.count}>{rows?.length ?? "…"}</span></h2>
          <p className={s.muted}>შეფუთული გზავნილები ჯგუფდება მაღაზიისა და აღების მისამართის მიხედვით: ერთი კურიერი თითო ჯგუფზე. QuickShipper-ის საცდელი გარემო.</p></div>
        <button className={s.textButton} onClick={() => void refresh()}>განახლება</button>
      </div>
      <div className={s.segmented} role="group" aria-label="ხედი">
        <button aria-pressed={tab === "queue"} onClick={() => setTab("queue")}>გასაგზავნი</button>
        <button aria-pressed={tab === "booked"} onClick={() => setTab("booked")}>დაჯავშნილი</button>
      </div>
      {error && <div role="alert" className={s.error}>{error}</div>}
      {rows === null ? <p role="status" className={s.muted}>იტვირთება…</p>
        : !rows.length ? <div className={s.empty}><h3>{tab === "queue" ? "გასაგზავნი არაფერია" : "დაჯავშნილი გზავნილები არ არის"}</h3><p>{tab === "queue" ? "გზავნილი აქ გამოჩნდება, როცა გამყიდველი შეკვეთას „მზად არის გასატანად“ მონიშნავს." : "დაჯავშნის შემდეგ აქ ნახავთ სტატუსს და თვალყურის დევნების ბმულს."}</p></div>
        : <ul className={s.jobList}>{rows.map((job) => <li key={job.id}>{tab === "queue" ? <QueueJob job={job} onDone={refresh} /> : <BookedJob job={job} onDone={refresh} />}</li>)}</ul>}
    </section>
  );
}

function JobSummary({ job }: { job: Job }) {
  return (
    <div className={s.jobSummary}>
      <p><strong>{job.product}</strong></p>
      <dl>
        <div><dt>აღება</dt><dd>{shopName(job.shop)} · {job.pickup}</dd></div>
        <div><dt>მიტანა</dt><dd>{job.customer} · {job.phone} · {addressText(job.address)}</dd></div>
        <div><dt>შეკვეთა</dt><dd>{job.shopOrderId}{job.service === "express" ? " · ექსპრესი" : ""}</dd></div>
        <div><dt>კურიერი აიღებს</dt><dd>{job.cashDue > 0 ? formatPrice(job.cashDue, "ka") + " (ნაღდი)" : "არაფერს — გადახდილია"}</dd></div>
      </dl>
    </div>
  );
}

function QueueJob({ job, onDone }: { job: Job; onDone: () => Promise<void> }) {
  const [from, setFrom] = useState(pointText(job.pickupPoint));
  const [to, setTo] = useState("");
  const [parcel, setParcel] = useState({ weight: "1", width: "30", height: "20", length: "15" });
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [choice, setChoice] = useState("");
  const [confirmNotBooked, setConfirmNotBooked] = useState(false);
  const [busy, setBusy] = useState<"" | "quote" | "book" | "manual">("");
  const [message, setMessage] = useState<{ kind: "error" | "ok"; text: string } | null>(job.courierRequest?.state === "unknown" ? { kind: "error", text: ERR.check } : null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const unclear = job.courierRequest?.state === "unknown" || message?.text === ERR.check;
  const id = (k: string) => `${job.id}-${k}`;

  function readForm() {
    const e: Record<string, string> = {};
    const a = parsePoint(from), b = parsePoint(to);
    if (!a) e.from = "ჩასვით კოორდინატები ფორმატით „41.7151, 44.8271“ (თბილისის ფარგლებში).";
    if (!b) e.to = "ჩასვით მიმღების კოორდინატები ფორმატით „41.7151, 44.8271“.";
    const nums = Object.fromEntries(Object.entries(parcel).map(([k, v]) => [k, Number(v)])) as Record<keyof typeof parcel, number>;
    if (!(nums.weight > 0 && nums.weight <= 1000)) e.weight = "წონა 0-დან 1000 კგ-მდე.";
    for (const k of ["width", "height", "length"] as const) if (!(nums[k] > 0 && nums[k] <= 400)) e[k] = "1–400 სმ.";
    setFieldErr(e);
    if (Object.keys(e).length) { document.getElementById(id(Object.keys(e)[0]))?.focus(); return null; }
    return { from: a!, to: b!, parcel: nums };
  }

  async function quote(ev: FormEvent) {
    ev.preventDefault(); setMessage(null);
    const f = readForm(); if (!f) return;
    setBusy("quote"); setOffers(null); setChoice("");
    const r = await send("/api/admin/quickshipper/quotes", "POST", {
      from: { street: job.pickup, ...f.from }, to: { street: addressText(job.address) || "Tbilisi", ...f.to },
      ...f.parcel, cash: job.cashDue > 0,
    });
    setBusy("");
    if (!r.ok) { setMessage({ kind: "error", text: r.data.error ? `ტარიფები ვერ მივიღეთ: ${r.data.error}` : "ტარიფები ვერ მივიღეთ." }); return; }
    const list = (r.data.offers as Offer[]).sort((x, y) => x.amount - y.amount);
    setOffers(list); setChoice(list[0] ? `${list[0].providerId}|${list[0].feeId}` : "");
    if (!list.length) setMessage({ kind: "error", text: job.cashDue > 0 ? "ამ მარშრუტზე ნაღდი ანგარიშსწორების მქონე კურიერი არ მოიძებნა." : "ამ მარშრუტზე შეთავაზება არ არის." });
  }

  async function book() {
    const f = readForm(); if (!f || !choice) return;
    const [providerId, feeId] = [Number(choice.split("|")[0]), choice.slice(choice.indexOf("|") + 1)];
    setBusy("book"); setMessage(null);
    const r = await send("/api/admin/quickshipper/book", "POST", {
      shipmentId: job.id, pickup: job.pickup, providerId, feeId, pickupPoint: f.from, dropOffPoint: f.to, parcel: f.parcel,
      ...(unclear && confirmNotBooked ? { confirmNotBooked: true } : {}),
    });
    setBusy("");
    if (r.ok) { setMessage({ kind: "ok", text: `დაჯავშნილია: ${r.data.reference}` }); await onDone(); return; }
    const code = r.data.code as string;
    setMessage({ kind: "error", text: code === "rejected" ? `QuickShipper-მა უარი თქვა: ${r.data.error}` : ERR[code] ?? "ჯავშანი ვერ შესრულდა. განაახლეთ რიგი." });
    if (code === "gone") await onDone();
  }

  async function manual(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const ref = String(new FormData(ev.currentTarget).get("ref") ?? "").trim();
    if (!ref) return;
    setBusy("manual");
    const r = await send("/api/admin/dispatch", "PATCH", { id: job.id, pickup: job.pickup, ref });
    setBusy("");
    if (r.ok) await onDone(); else setMessage({ kind: "error", text: r.status === 503 ? "საცავი დროებით მიუწვდომელია. განაახლეთ და სცადეთ თავიდან." : r.status === 409 && /in progress/.test(r.data.error ?? "") ? ERR.busy : "ნომერი ვერ შეინახა: შეიძლება უკვე გამოყენებულია ან რიგი შეიცვალა." });
  }

  const field = (k: keyof typeof parcel, label: string) => (
    <label>{label}<input id={id(k)} type="number" inputMode="decimal" min="0" step="any" value={parcel[k]} aria-invalid={!!fieldErr[k]} onChange={(e) => { setParcel({ ...parcel, [k]: e.target.value }); setOffers(null); }} />{fieldErr[k] && <span className={s.fieldError}>{fieldErr[k]}</span>}</label>
  );

  return (
    <article className={s.job}>
      <JobSummary job={job} />
      <form onSubmit={quote} noValidate className={s.bookForm}>
        <fieldset disabled={!!busy}>
          <legend>კურიერის დაჯავშნა</legend>
          <div className={s.fieldRow}>
            <label>აღების კოორდინატები<input id={id("from")} value={from} placeholder="41.7151, 44.8271" inputMode="decimal" aria-invalid={!!fieldErr.from} aria-describedby={id("hint")} onChange={(e) => { setFrom(e.target.value); setOffers(null); }} />{fieldErr.from && <span className={s.fieldError}>{fieldErr.from}</span>}</label>
            <label>მიტანის კოორდინატები<input id={id("to")} value={to} placeholder="41.7093, 44.7637" inputMode="decimal" aria-invalid={!!fieldErr.to} aria-describedby={id("hint")} onChange={(e) => { setTo(e.target.value); setOffers(null); }} />{fieldErr.to && <span className={s.fieldError}>{fieldErr.to}</span>}</label>
          </div>
          <p id={id("hint")} className={s.fieldHint}>Google Maps-ზე დააწკაპუნეთ მისამართზე მარჯვენა ღილაკით და დააკოპირეთ კოორდინატები. აღების წერტილი შემდეგ ჯერზე თავად შეივსება.</p>
          <div className={s.parcelRow}>{field("weight", "წონა, კგ")}{field("length", "სიგრძე, სმ")}{field("width", "სიგანე, სმ")}{field("height", "სიმაღლე, სმ")}</div>
          <button className={s.editButton}>{busy === "quote" ? "იტვირთება…" : "ტარიფების ნახვა"}</button>
        </fieldset>
      </form>

      {offers && offers.length > 0 && (
        <fieldset className={s.offers} disabled={!!busy}>
          <legend>აირჩიეთ კურიერი</legend>
          {offers.map((o) => { const v = `${o.providerId}|${o.feeId}`; return (
            <label key={v} className={s.offer}><input type="radio" name={id("offer")} value={v} checked={choice === v} onChange={() => setChoice(v)} /><span>{o.provider}{o.speed ? ` · ${o.speed}` : ""}</span><strong>{o.amount} {o.currency === "GEL" ? "₾" : o.currency}</strong></label>
          ); })}
          {unclear && <label className={s.confirmBox}><input type="checkbox" checked={confirmNotBooked} onChange={(e) => setConfirmNotBooked(e.target.checked)} /> შევამოწმე QuickShipper-ის პანელი: ამ გზავნილზე ჯავშანი არ არის</label>}
          <button type="button" className={s.primary} onClick={() => void book()} disabled={!choice || !!busy}>{busy === "book" ? "იჯავშნება…" : "კურიერის დაჯავშნა"}</button>
        </fieldset>
      )}
      {message && <p role={message.kind === "error" ? "alert" : "status"} className={message.kind === "error" ? s.error : s.success}>{message.text}</p>}

      <details className={s.manual}>
        <summary>უკვე დაჯავშნეთ სხვა გზით? ჯავშნის ნომრის ხელით შეყვანა</summary>
        <form onSubmit={manual} className={s.manualForm}>
          <label>ჯავშნის ნომერი<input name="ref" required maxLength={150} disabled={!!busy} /></label>
          <button className={s.editButton} disabled={!!busy}>{busy === "manual" ? "ინახება…" : "შენახვა"}</button>
        </form>
      </details>
    </article>
  );
}

function BookedJob({ job, onDone }: { job: Job; onDone: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const qs = job.quickshipper;
  const actions: [string, string][] = job.progress.stage === "returning" ? [["received", "დაბრუნდა გამყიდველთან"]]
    : ["booked", "retry"].includes(job.progress.stage) ? [["delivered", "ჩაბარდა"], ["absent", "მიმღები არ დახვდა"], ["refused", "მიმღებმა უარი თქვა"], ["incident", "დაზიანება ან კურიერის შეცდომა"]]
    : job.progress.stage === "review" ? [["delivered", "განხილულია: ჩაბარდა"], ["return", "განხილულია: ბრუნდება გამყიდველთან"]] : [];

  async function act(action: string) {
    setBusy(true); setMessage("");
    const r = await send("/api/admin/dispatch", "PATCH", { id: job.id, expectedStage: job.progress.stage, action });
    setBusy(false);
    if (r.ok) await onDone(); else setMessage("სტატუსი ვერ შეიცვალა. განაახლეთ გვერდი.");
  }
  async function check() {
    setBusy(true); setMessage("");
    const r = await send("/api/admin/quickshipper/status", "POST", { shipmentId: job.shipmentId });
    setBusy(false);
    if (r.ok) await onDone(); else setMessage(`QuickShipper-ის სტატუსი ვერ მივიღეთ${r.data.error ? `: ${r.data.error}` : "."}`);
  }

  return (
    <article className={s.job}>
      <JobSummary job={job} />
      <div className={s.bookedInfo}>
        <span className={job.progress.stage === "delivered" ? s.stockBadge : ["review", "returning", "returned"].includes(job.progress.stage) ? s.outBadge : s.skyBadge}>{STAGE[job.progress.stage] ?? job.progress.stage}</span>
        <span>ჯავშანი: <strong>{job.ref}</strong></span>
        {qs && <span>{qs.providerName || "QuickShipper"}{qs.status ? ` · ${QS_STATUS[qs.status] ?? qs.status}` : ""}{qs.fee ? ` · ${formatPrice(qs.fee, "ka")}` : ""}</span>}
        {job.progress.attempts > 0 && <span>წარუმატებელი მცდელობა: {job.progress.attempts}</span>}
        {job.progress.stage === "returned" && job.progress.refundDue ? <span>დასაბრუნებელი თანხა: {formatPrice(job.progress.refundDue, "ka")}</span> : null}
      </div>
      <div className={s.rowActions} style={{ justifyContent: "flex-start", marginTop: 12 }}>
        {qs?.trackingUrl && <a className={s.editButton} href={qs.trackingUrl} target="_blank" rel="noopener noreferrer">თვალყურის დევნება</a>}
        {qs && <button className={s.editButton} onClick={() => void check()} disabled={busy}>QuickShipper-ის სტატუსი</button>}
        {actions.map(([a, label]) => <button key={a} className={s.editButton} onClick={() => void act(a)} disabled={busy}>{label}</button>)}
      </div>
      {message && <p role="alert" className={s.error}>{message}</p>}
    </article>
  );
}
