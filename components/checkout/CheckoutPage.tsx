"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { OrderSummary, PromoCodeField } from "@/components/cart/OrderSummary";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductImage } from "@/components/product/ProductImage";
import { Overlay } from "@/components/ui/Overlay";
import { AlertIcon, CartIcon, CheckIcon, WalletIcon } from "@/components/ui/icons";
import { DISTRICTS, SAME_DAY_CUTOFF_HOUR } from "@/lib/delivery";
import { formatGeorgianPhone, formatPrice, isValidGeorgianMobile } from "@/lib/format";
import { sellerIdFor } from "@/lib/marketplace";
import { SLOTS, type PaymentMethod } from "@/lib/orders";
import { getProduct, unitPrice } from "@/lib/products";

type Form = {
  name: string; phone: string; email: string;
  districtId: string; street: string; building: string; apartment: string; floor: string; instructions: string;
  day: "today" | "tomorrow"; slot: string; payment: PaymentMethod; saveAddress: boolean; saveContact: boolean;
};
type Errors = Partial<Record<keyof Form, string>>;

const tbilisiHour = () => new Date(Date.now() + 4 * 3600_000).getUTCHours();

function Field({ id, label, error, required, children, hint }: { id: string; label: string; error?: string; required?: boolean; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label} {required && <span className="text-carmine" aria-hidden="true">*</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-xs text-ink-3">{hint}</p>}
      {error && <p id={`${id}-err`} className="mt-1 flex items-center gap-1 text-xs text-carmine"><AlertIcon size={14} /> {error}</p>}
    </div>
  );
}

/** Georgian wording for the checkout API's messages (the API answers in English). */
const CHECKOUT_ERRORS_KA: [RegExp, string][] = [
  [/Prices changed/, "ფასები შეიცვალა. კალათა განახლდა — გადაამოწმეთ ჯამი და სცადეთ თავიდან."],
  [/Stock changed/, "მარაგი შეიცვალა. შეამცირეთ რაოდენობა ან წაშალეთ მიუწვდომელი პროდუქტი."],
  [/temporarily unavailable/, "სერვისი დროებით მიუწვდომელია. სცადეთ თავიდან — შეკვეთა ორჯერ არ გაფორმდება."],
  [/Orders changed concurrently/, "ბევრი შეკვეთა ერთდროულად. სცადეთ თავიდან."],
  [/Georgian mobile/, "მიუთითეთ ქართული მობილურის ნომერი."],
  [/contact and address/, "შეამოწმეთ საკონტაქტო და მისამართის ველები."],
  [/Check your email/, "შეამოწმეთ ელფოსტა."],
  [/supported district/, "აირჩიეთ უბანი სიიდან."],
  [/not accepting orders/, "ეს მაღაზია ახლა შეკვეთებს არ იღებს."],
  [/option is unavailable|Unknown product option/, "არჩეული ვარიანტი მიუწვდომელია."],
  [/Promo code/, "პრომოკოდი ამ შეკვეთისთვის არ მოქმედებს."],
  [/Express delivery is unavailable/, "ექსპრეს მიტანა მიუწვდომელია. აირჩიეთ სტანდარტული."],
  [/delivery service/, "აირჩიეთ მიტანის სერვისი."],
  [/Reload checkout|customer session/, "განაახლეთ გვერდი და სცადეთ თავიდან."],
  [/Cart must contain|Invalid item|Duplicate cart line|Invalid checkout data/, "კალათაში შეცდომაა. განაახლეთ გვერდი."],
];
const checkoutErrorKa = (message: string) => CHECKOUT_ERRORS_KA.find(([re]) => re.test(message))?.[1] ?? "შეკვეთა ვერ გაფორმდა. სცადეთ თავიდან.";

const input = "h-12 w-full rounded-2xl border border-line bg-card px-4 text-[15px] text-ink placeholder:text-ink-3 focus:border-azul focus:outline-none aria-[invalid=true]:border-carmine";

export function CheckoutPage() {
  const store = useStore();
  const { cart, hydrated, lang, t, tx, district, setDistrictId, subtotal, discount, shipping, total, promo, profile, addresses, placeOrder, setProfile, saveAddress } = store;
  const {service,setService,quotes}=store;
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [addrChoice, setAddrChoice] = useState<string>("new");
  const [f, setF] = useState<Form>({
    name: "", phone: "+995 ", email: "", districtId: district.id, street: "", building: "", apartment: "", floor: "", instructions: "",
    day: "today", slot: SLOTS[2], payment: "card", saveAddress: true, saveContact: true,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  // Prefill from the saved profile and default address once storage has loaded.
  useEffect(() => {
    if (!hydrated) return;
    setF((x) => ({ ...x, name: x.name || profile.name, phone: x.phone.trim() !== "+995" ? x.phone : profile.phone || "+995 ", email: x.email || profile.email }));
    if (defaultAddr) pickAddress(defaultAddr.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  function pickAddress(id: string) {
    setAddrChoice(id);
    const a = addresses.find((x) => x.id === id);
    if (!a) return;
    setF((x) => ({ ...x, districtId: a.districtId, street: a.street, building: a.building, apartment: a.apartment ?? "", floor: a.floor ?? "", instructions: a.instructions ?? "", saveAddress: false }));
    setDistrictId(a.districtId);
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const prepaid = f.payment === "card" ? total : shipping;
  function validate(): Errors {
    const e: Errors = {};
    if (f.name.trim().length < 2) e.name = tx("შეიყვანე სახელი და გვარი", "Enter your full name");
    if (!isValidGeorgianMobile(f.phone)) e.phone = tx("შეიყვანე სწორი მობილური: +995 5XX XX XX XX", "Enter a valid mobile number: +995 5XX XX XX XX");
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = tx("ელ-ფოსტა არასწორია", "That email address isn't valid");
    if (f.street.trim().length < 3) e.street = tx("შეიყვანე ქუჩა", "Enter the street");
    if (!f.building.trim()) e.building = tx("შეიყვანე შენობის ნომერი", "Enter the building number");
    if (f.instructions.length > 200) e.instructions = tx("მაქსიმუმ 200 სიმბოლო", "200 characters at most");
    return e;
  }

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setPayError(null);
    const e = validate();
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus());
      return;
    }
    if (prepaid > 0) setPayOpen(true);
    else finish();
  }

  async function finish() {
    if (submitting) return;
    setSubmitting(true);
    try {
      const contact = { name: f.name.trim(), phone: formatGeorgianPhone(f.phone), email: f.email.trim() };
      const address = { districtId: f.districtId, street: f.street.trim(), building: f.building.trim(), apartment: f.apartment.trim() || undefined, floor: f.floor.trim() || undefined, instructions: f.instructions.trim() || undefined };
      if (f.saveContact) setProfile(contact);
      if (f.saveAddress && addrChoice === "new") saveAddress({ ...address, label: tx("მისამართი", "Address"), isDefault: addresses.length === 0 });
      const order = await placeOrder({
        items: cart.map((i) => {
          const p = getProduct(i.productId)!;
          return { ...i, name: p.name, unitPrice: unitPrice(p, i.variant), image: p.image, sellerId: sellerIdFor(p), sku: p.sku };
        }),
        contact, address, window: { day: service==="express"?"today":"tomorrow", slot:"" }, payment: f.payment,
        subtotal, discount, promoCode: promo?.code, delivery: shipping, total, service, prepaid, cashDue: Math.round((total-prepaid)*100)/100,
      });
      router.push(`/order/${order.id}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Order could not be saved.";
      // Prices or stock moved on the server: reload the live catalog so the cart shows current figures.
      if (/Prices changed|Stock changed/.test(message)) window.dispatchEvent(new Event("tm:catalog-stale"));
      setPayError(lang === "ka" ? checkoutErrorKa(message) : message);
      setSubmitting(false);
    }
  }

  if (hydrated && cart.length === 0 && !submitting)
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-rose-50 text-rose-700"><CartIcon size={34} /></span>
        <h1 className="mt-4 font-display text-2xl font-bold">{t.cartEmptyTitle}</h1>
        <p className="mt-2 text-ink-3">{tx("შეკვეთის გასაფორმებლად კალათაში პროდუქტი უნდა იყოს.", "Add something to your cart to check out.")}</p>
        <Link href="/" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-buy px-6 font-semibold text-night hover:bg-buy-600">{t.continueShopping}</Link>
      </div>
    );

  const errCount = Object.values(errors).filter(Boolean).length;
  const aria = (k: keyof Form) => ({ name: k, id: `co-${k}`, "aria-invalid": Boolean(errors[k]), "aria-describedby": errors[k] ? `co-${k}-err` : undefined });

  return (
    <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-8">
      <Breadcrumbs items={[{ label: t.cart, href: "/cart" }, { label: t.checkout }]} />
      <h1 className="mt-3 font-display text-[26px] font-bold tracking-tight sm:text-4xl">{t.checkout}</h1>
      <p className="mt-1 text-sm text-ink-3">{tx("სტუმრის სახით — რეგისტრაცია საჭირო არ არის. შეკვეთა სადემონსტრაციოა.", "As a guest, no account needed. This is a demo order.")}</p>

      <form ref={formRef} noValidate onSubmit={submit} className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <div className="min-w-0 space-y-6">
          {errCount > 0 && (
            <div role="alert" className="flex items-start gap-3 rounded-2xl bg-rose-50 p-4 text-sm text-carmine">
              <AlertIcon size={18} className="mt-0.5 shrink-0" />
              {tx(`შეასწორე ${errCount} ველი ქვემოთ.`, `Fix ${errCount} ${errCount === 1 ? "field" : "fields"} below.`)}
            </div>
          )}

          <section aria-labelledby="co-contact" className="rounded-[28px] border border-line bg-card p-5 sm:p-6">
            <h2 id="co-contact" className="font-display text-xl font-bold">{tx("საკონტაქტო ინფორმაცია", "Contact details")}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field id="co-name" label={tx("სახელი და გვარი", "Full name")} error={errors.name} required>
                  <input {...aria("name")} autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} placeholder={tx("ნინო ბერიძე", "Nino Beridze")} className={input} />
                </Field>
              </div>
              <Field id="co-phone" label={tx("მობილური", "Mobile")} error={errors.phone} required hint={tx("კურიერი დაგირეკავს მიტანამდე", "The courier calls before arriving")}>
                <input {...aria("phone")} type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => set("phone", formatGeorgianPhone(e.target.value))} placeholder="+995 5XX XX XX XX" className={input} />
              </Field>
              <Field id="co-email" label={tx("ელ-ფოსტა (არასავალდებულო)", "Email (optional)")} error={errors.email} hint={tx("შეკვეთის დადასტურებისთვის", "For your order confirmation")}>
                <input {...aria("email")} type="email" inputMode="email" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="nino@example.ge" className={input} />
              </Field>
            </div>
            <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
              <input type="checkbox" checked={f.saveContact} onChange={(e) => set("saveContact", e.target.checked)} className="h-5 w-5 accent-[var(--color-ink)]" />
              {tx("დაიმახსოვრე ჩემი მონაცემები ამ მოწყობილობაზე", "Remember my details on this device")}
            </label>
          </section>

          <section aria-labelledby="co-address" className="rounded-[28px] border border-line bg-card p-5 sm:p-6">
            <h2 id="co-address" className="font-display text-xl font-bold">{tx("მიტანის მისამართი თბილისში", "Delivery address in Tbilisi")}</h2>
            {addresses.length > 0 && (
              <div className="mt-4 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={tx("შენახული მისამართები", "Saved addresses")}>
                {addresses.map((a) => (
                  <label key={a.id} className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border p-3 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-azul ${addrChoice === a.id ? "border-ink bg-paper-2" : "border-line"}`}>
                    <input type="radio" name="addr" className="mt-0.5 h-5 w-5 accent-[var(--color-ink)]" checked={addrChoice === a.id} onChange={() => pickAddress(a.id)} />
                    <span><strong className="font-semibold">{a.label}</strong><br /><span className="text-ink-3">{DISTRICTS.find((x) => x.id === a.districtId)?.name[lang]}, {a.street} {a.building}{a.apartment ? `, ბ. ${a.apartment}` : ""}</span></span>
                  </label>
                ))}
                <label className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl border p-3 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-azul ${addrChoice === "new" ? "border-ink bg-paper-2" : "border-line"}`}>
                  <input type="radio" name="addr" className="h-5 w-5 accent-[var(--color-ink)]" checked={addrChoice === "new"} onChange={() => { setAddrChoice("new"); setF((x) => ({ ...x, street: "", building: "", apartment: "", floor: "", instructions: "", saveAddress: true })); }} />
                  {tx("ახალი მისამართი", "New address")}
                </label>
              </div>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field id="co-districtId" label={tx("უბანი", "District")} required>
                <select name="districtId" id="co-districtId" value={f.districtId} onChange={(e) => { set("districtId", e.target.value); setDistrictId(e.target.value); }} className={`${input} min-w-0 pr-10`}>
                  {DISTRICTS.map((x) => <option key={x.id} value={x.id}>{x.name[lang]}</option>)}
                </select>
              </Field>
              <Field id="co-street" label={tx("ქუჩა", "Street")} error={errors.street} required>
                <input {...aria("street")} autoComplete="address-line1" value={f.street} onChange={(e) => set("street", e.target.value)} placeholder={tx("ჭავჭავაძის გამზირი", "Chavchavadze Avenue")} className={input} />
              </Field>
              <div className="grid grid-cols-3 gap-3 sm:col-span-2">
                <Field id="co-building" label={tx("შენობა", "Building")} error={errors.building} required>
                  <input {...aria("building")} value={f.building} onChange={(e) => set("building", e.target.value)} placeholder="37" className={input} />
                </Field>
                <Field id="co-apartment" label={tx("ბინა", "Apt.")}>
                  <input {...aria("apartment")} value={f.apartment} onChange={(e) => set("apartment", e.target.value)} placeholder="12" className={input} />
                </Field>
                <Field id="co-floor" label={tx("სართული", "Floor")}>
                  <input {...aria("floor")} inputMode="numeric" value={f.floor} onChange={(e) => set("floor", e.target.value)} placeholder="4" className={input} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field id="co-instructions" label={tx("მითითება კურიერისთვის", "Delivery instructions")} error={errors.instructions} hint={tx("მაგ. სადარბაზოს კოდი, ორიენტირი", "E.g. entrance code, landmark")}>
                  <textarea {...aria("instructions")} rows={3} value={f.instructions} onChange={(e) => set("instructions", e.target.value)} placeholder={tx("სადარბაზოს კოდი 1234, მე-2 სადარბაზო", "Entrance code 1234, second entrance")} className={`${input} h-auto py-3`} />
                </Field>
              </div>
            </div>
            {addrChoice === "new" && (
              <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
                <input type="checkbox" checked={f.saveAddress} onChange={(e) => set("saveAddress", e.target.checked)} className="h-5 w-5 accent-[var(--color-ink)]" />
                {tx("შეინახე მისამართი პროფილში", "Save this address to my account")}
              </label>
            )}
          </section>

          <section aria-labelledby="co-window" className="rounded-[28px] border border-line bg-card p-5 sm:p-6">
            <h2 id="co-window" className="font-display text-xl font-bold">{tx("მიტანის არჩევა","Delivery service")}</h2>
            <p>{tx("საცდელი ტარიფები","Sandbox rates")} · {quotes.shipments} {tx("მაღაზია","shop(s)")}</p>
            {(["standard","express"] as const).map(k=>quotes[k]!==null && <label key={k} className="mt-3 flex gap-3"><input type="radio" name="service" checked={service===k} onChange={()=>setService(k)}/>{k==="standard"?tx("სტანდარტული · 3 დღეში","Standard · within 3 days"):tx("ექსპრესი · დღეს","Express · today")} · {formatPrice(quotes[k]!,lang)}</label>)}
            <p className="mt-4 text-sm">{tx("ჩაბარების ორი წარუმატებელი მცდელობის შემდეგ ამანათი ბრუნდება გატანის წერტილში. თუ მიზეზი მიმღების არყოფნა ან უარია, მიტანის საფასური არ ანაზღაურდება.","After two unsuccessful attempts the parcel returns to its pickup point. For recipient absence or refusal the delivery fee is retained.")}</p>
          </section>

          <section aria-labelledby="co-pay" className="rounded-[28px] border border-line bg-card p-5 sm:p-6">
            <h2 id="co-pay" className="font-display text-xl font-bold">{tx("გადახდა", "Payment")}</h2>
            <div className="mt-4 grid gap-3" role="radiogroup" aria-label={tx("გადახდის მეთოდი", "Payment method")}>
              {(["card", "cash"] as const).map((m) => (
                <label key={m} className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-azul ${f.payment === m ? "border-ink bg-paper-2" : "border-line"}`}>
                  <input type="radio" name="payment" className="mt-0.5 h-5 w-5 accent-[var(--color-ink)]" checked={f.payment === m} onChange={() => set("payment", m)} />
                  <span className="text-sm">
                    <span className="flex items-center gap-2 font-semibold text-ink">
                      {m === "card" ? tx("ბარათით გადახდა", "Pay by card") : tx("ნაღდი ფული მიტანისას", "Cash on delivery")}
                      <span className="rounded-full bg-ochre-50 px-2 py-0.5 text-[11px] font-bold text-ochre-700">{tx("სადემო", "Demo")}</span>
                    </span>
                    <span className="mt-0.5 block text-ink-3">
                      {m === "card"
                        ? tx("სიმულირებული გადახდა: ბარათის მონაცემებს არ ვითხოვთ და არ ვინახავთ.", "Simulated payment: no card details are requested or stored.")
                        : tx("მიტანის საფასური წინასწარ, ნივთის თანხა კურიერთან.", "Prepay delivery and pay the courier for the goods.")}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            {payError && <p role="alert" className="mt-3 flex items-center gap-2 rounded-2xl bg-rose-50 p-3 text-sm text-carmine"><AlertIcon size={16} /> {payError}</p>}
          </section>
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-40">
          <OrderSummary title={tx("შენი შეკვეთა", "Your order")}>
            <ul className="max-h-64 space-y-3 overflow-y-auto">
              {cart.map((i) => {
                const p = getProduct(i.productId);
                if (!p) return null;
                return (
                  <li key={i.key} className="flex items-center gap-3 text-sm">
                    <ProductImage src={p.image} alt="" fallbackLabel=" " sizes="48px" className="h-12 w-12 shrink-0 rounded-xl" />
                    <span className="line-clamp-2 min-w-0 flex-1">{p.name[lang]} <span className="text-ink-3">× {i.quantity}</span></span>
                    <span className="font-semibold">{formatPrice(unitPrice(p, i.variant) * i.quantity, lang)}</span>
                  </li>
                );
              })}
            </ul>
            <PromoCodeField />
            <p>{tx("ახლა გადასახდელი","Due now")}: {formatPrice(prepaid,lang)} · {tx("კურიერთან","Due to courier")}: {formatPrice(total-prepaid,lang)}</p>
            <button type="submit" disabled={submitting} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-buy px-6 font-semibold text-night hover:bg-buy-600 disabled:opacity-70">
              {submitting ? tx("მუშავდება…", "Placing order…") : prepaid > 0 ? <><WalletIcon size={18} /> {tx(`გადახდა ${formatPrice(prepaid, lang)}`, `Pay ${formatPrice(prepaid, lang)}`)}</> : tx("შეკვეთის დადასტურება", "Place order")}
            </button>
            <p className="text-center text-xs text-ink-3">{tx("სადემონსტრაციო შეკვეთა — რეალური გადახდა და მიტანა არ მოხდება.", "Demo order: no real payment or delivery happens.")}</p>
          </OrderSummary>
        </aside>
      </form>

      <Overlay open={payOpen} onClose={() => setPayOpen(false)} labelledBy="pay-title">
        <div className="p-6 sm:p-8 md:mx-auto md:max-w-md">
          <span className="rounded-full bg-ochre-50 px-2.5 py-1 text-xs font-bold text-ochre-700">{tx("სადემო გადახდა", "Demo payment")}</span>
          <h2 id="pay-title" className="mt-3 font-display text-2xl font-bold">{tx("გადახდის სიმულაცია", "Payment simulation")}</h2>
          <p className="mt-2 text-sm text-ink-2">
            {tx(`ნამდვილ მაღაზიაში აქ ბანკის დაცული გვერდი გაიხსნებოდა. თანხა: ${formatPrice(prepaid, lang)}. აირჩიე შედეგი:`, `A real store would open the bank's secure page here. Amount: ${formatPrice(prepaid, lang)}. Choose an outcome:`)}
          </p>
          <div className="mt-5 grid gap-2">
            <button type="button" onClick={() => { setPayOpen(false); finish(); }} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-leaf px-5 font-semibold text-white hover:opacity-90">
              <CheckIcon size={18} /> {tx("გადახდა წარმატებულია", "Payment succeeds")}
            </button>
            <button type="button" onClick={() => { setPayOpen(false); setPayError(tx("ბანკმა გადახდა უარყო. სცადე თავიდან ან აირჩიე ნაღდი ფული მიტანისას.", "The bank declined the payment. Try again or choose cash on delivery.")); }} className="inline-flex min-h-12 items-center justify-center rounded-full border border-carmine px-5 font-semibold text-carmine hover:bg-rose-50">
              {tx("გადახდა უარყოფილია", "Payment is declined")}
            </button>
            <button type="button" onClick={() => setPayOpen(false)} className="min-h-11 text-sm font-semibold text-ink-3 hover:text-ink">{tx("გაუქმება", "Cancel")}</button>
          </div>
        </div>
      </Overlay>
    </div>
  );
}
