"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useNow, StatusPill } from "@/components/checkout/OrderDetail";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard } from "@/components/product/ProductCard";
import { AlertIcon, CartIcon, HeartIcon, PinIcon, PlusIcon, TrashIcon, UserIcon } from "@/components/ui/icons";
import { DISTRICTS } from "@/lib/delivery";
import { formatGeorgianPhone, formatPrice, isValidGeorgianMobile } from "@/lib/format";
import type { Address } from "@/lib/orders";
import { getProduct } from "@/lib/products";
import type { Product } from "@/lib/types";

const input = "h-12 w-full rounded-2xl border border-line bg-card px-4 text-[15px] text-ink placeholder:text-ink-3 focus:border-azul focus:outline-none aria-[invalid=true]:border-carmine";

export function AccountShell({ title, children }: { title: string; children: ReactNode }) {
  const { t, tx, profile, wishlist, orders, hydrated } = useStore();
  const path = usePathname();
  const tabs = [
    { href: "/account", label: tx("პროფილი და მისამართები", "Profile & addresses"), icon: UserIcon },
    { href: "/account/wishlist", label: `${t.wishlist}${hydrated && wishlist.length ? ` (${wishlist.length})` : ""}`, icon: HeartIcon },
    { href: "/account/orders", label: `${tx("შეკვეთები", "Orders")}${hydrated && orders.length ? ` (${orders.length})` : ""}`, icon: CartIcon },
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-8">
      <Breadcrumbs items={[{ label: t.account, href: path === "/account" ? undefined : "/account" }, ...(path === "/account" ? [] : [{ label: title }])]} />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-1 text-sm text-ink-3">
            {hydrated && profile.name ? tx(`გამარჯობა, ${profile.name.split(" ")[0]}! `, `Hello, ${profile.name.split(" ")[0]}! `) : ""}
            {tx("მისამართები და პროფილის ფორმა ინახება ამ მოწყობილობაზე.", "Addresses and profile details are saved on this device.")}
          </p>
        </div>
      </div>
      <nav aria-label={t.account} className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = path === href || (href !== "/account" && path.startsWith(href));
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${active ? "border-ink bg-ink text-white" : "border-line bg-card text-ink hover:border-ink-3"}`}>
              <Icon size={16} /> {label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-6">{children}</div>
    </div>
  );
}

export function ProfileAndAddresses() {
  const { tx } = useStore();
  return (
    <AccountShell title={tx("ჩემი ანგარიში", "My account")}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-start">
        <ProfileForm />
        <Addresses />
      </div>
    </AccountShell>
  );
}

function ProfileForm() {
  const { profile, setProfile, hydrated, tx, showToast } = useStore();
  const [draft, setDraft] = useState<typeof profile | null>(null);
  const p = draft ?? profile;
  const [errors, setErrors] = useState<{ name?: string; phone?: string; email?: string }>({});
  if (!hydrated) return <div className="skeleton h-80 rounded-[28px]" aria-hidden="true" />;

  function save(e: React.FormEvent) {
    e.preventDefault();
    const err: typeof errors = {};
    if (p.name.trim().length < 2) err.name = tx("შეიყვანე სახელი და გვარი", "Enter your full name");
    if (p.phone.replace(/\D/g, "").length > 3 && !isValidGeorgianMobile(p.phone)) err.phone = tx("ფორმატი: +995 5XX XX XX XX", "Format: +995 5XX XX XX XX");
    if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(p.email)) err.email = tx("ელ-ფოსტა არასწორია", "That email address isn't valid");
    setErrors(err);
    if (Object.keys(err).length) return;
    setProfile({ name: p.name.trim(), phone: p.phone.replace(/\D/g, "").length > 3 ? formatGeorgianPhone(p.phone) : "", email: p.email.trim() });
    setDraft(null);
    showToast({ message: tx("პროფილი შენახულია", "Profile saved") });
  }

  const field = (k: "name" | "phone" | "email", label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={`pf-${k}`} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <input id={`pf-${k}`} value={p[k]} aria-invalid={Boolean(errors[k])} aria-describedby={errors[k] ? `pf-${k}-err` : undefined} onChange={(e) => setDraft({ ...p, [k]: k === "phone" ? formatGeorgianPhone(e.target.value) : e.target.value })} className={input} {...props} />
      {errors[k] && <p id={`pf-${k}-err`} className="mt-1 flex items-center gap-1 text-xs text-carmine"><AlertIcon size={14} /> {errors[k]}</p>}
    </div>
  );

  return (
    <form noValidate onSubmit={save} className="space-y-4 rounded-[28px] border border-line bg-card p-5 sm:p-6">
      <h2 className="font-display text-xl font-bold">{tx("პირადი ინფორმაცია", "Personal details")}</h2>
      {field("name", tx("სახელი და გვარი", "Full name"), { autoComplete: "name", placeholder: tx("ნინო ბერიძე", "Nino Beridze") })}
      {field("phone", tx("მობილური", "Mobile"), { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "+995 5XX XX XX XX", onFocus: () => !p.phone && setDraft({ ...p, phone: "+995 " }) })}
      {field("email", tx("ელ-ფოსტა", "Email"), { type: "email", inputMode: "email", autoComplete: "email", placeholder: "nino@example.ge" })}
      <button type="submit" disabled={!draft} className="min-h-12 rounded-full bg-buy px-6 font-semibold text-night hover:bg-buy-600 disabled:bg-market-3">{tx("ცვლილებების შენახვა", "Save changes")}</button>
    </form>
  );
}

const emptyAddr: Omit<Address, "id"> = { label: "", districtId: "vake", street: "", building: "", apartment: "", floor: "", instructions: "" };

function Addresses() {
  const { addresses, saveAddress, removeAddress, hydrated, lang, tx, showToast } = useStore();
  const [editing, setEditing] = useState<(Omit<Address, "id"> & { id?: string }) | null>(null);
  const [errors, setErrors] = useState<{ street?: string; building?: string }>({});
  if (!hydrated) return <div className="skeleton h-80 rounded-[28px]" aria-hidden="true" />;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const err: typeof errors = {};
    if (editing.street.trim().length < 3) err.street = tx("შეიყვანე ქუჩა", "Enter the street");
    if (!editing.building.trim()) err.building = tx("შეიყვანე შენობის ნომერი", "Enter the building number");
    setErrors(err);
    if (Object.keys(err).length) return;
    saveAddress({ ...editing, label: editing.label.trim() || tx("მისამართი", "Address") });
    setEditing(null);
    showToast({ message: tx("მისამართი შენახულია", "Address saved") });
  }

  function remove(a: Address) {
    removeAddress(a.id);
    showToast({ message: tx("მისამართი წაიშალა", "Address deleted"), actionLabel: tx("დაბრუნება", "Undo"), onAction: () => saveAddress(a) });
  }

  return (
    <section aria-labelledby="addr-title" className="rounded-[28px] border border-line bg-card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="addr-title" className="font-display text-xl font-bold">{tx("შენახული მისამართები", "Saved addresses")}</h2>
        {!editing && (
          <button type="button" onClick={() => { setErrors({}); setEditing({ ...emptyAddr, isDefault: addresses.length === 0 }); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-ink/20 px-4 text-sm font-semibold hover:border-ink">
            <PlusIcon size={16} /> {tx("დამატება", "Add")}
          </button>
        )}
      </div>

      {editing ? (
        <form noValidate onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="ad-label" className="mb-1.5 block text-sm font-semibold">{tx("სახელწოდება", "Label")}</label>
            <input id="ad-label" value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} placeholder={tx("სახლი, სამსახური…", "Home, work…")} className={input} />
          </div>
          <div>
            <label htmlFor="ad-district" className="mb-1.5 block text-sm font-semibold">{tx("უბანი", "District")}</label>
            <select id="ad-district" value={editing.districtId} onChange={(e) => setEditing({ ...editing, districtId: e.target.value })} className={`${input} pr-10`}>
              {DISTRICTS.map((d) => <option key={d.id} value={d.id}>{d.name[lang]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="ad-street" className="mb-1.5 block text-sm font-semibold">{tx("ქუჩა", "Street")} <span className="text-carmine" aria-hidden="true">*</span></label>
            <input id="ad-street" value={editing.street} aria-invalid={Boolean(errors.street)} onChange={(e) => setEditing({ ...editing, street: e.target.value })} className={input} />
            {errors.street && <p className="mt-1 text-xs text-carmine">{errors.street}</p>}
          </div>
          <div className="grid grid-cols-3 gap-3 sm:col-span-2">
            <div>
              <label htmlFor="ad-building" className="mb-1.5 block text-sm font-semibold">{tx("შენობა", "Building")} <span className="text-carmine" aria-hidden="true">*</span></label>
              <input id="ad-building" value={editing.building} aria-invalid={Boolean(errors.building)} onChange={(e) => setEditing({ ...editing, building: e.target.value })} className={input} />
              {errors.building && <p className="mt-1 text-xs text-carmine">{errors.building}</p>}
            </div>
            <div>
              <label htmlFor="ad-apt" className="mb-1.5 block text-sm font-semibold">{tx("ბინა", "Apt.")}</label>
              <input id="ad-apt" value={editing.apartment ?? ""} onChange={(e) => setEditing({ ...editing, apartment: e.target.value })} className={input} />
            </div>
            <div>
              <label htmlFor="ad-floor" className="mb-1.5 block text-sm font-semibold">{tx("სართული", "Floor")}</label>
              <input id="ad-floor" value={editing.floor ?? ""} onChange={(e) => setEditing({ ...editing, floor: e.target.value })} className={input} />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="ad-notes" className="mb-1.5 block text-sm font-semibold">{tx("მითითება კურიერისთვის", "Delivery instructions")}</label>
            <textarea id="ad-notes" rows={2} value={editing.instructions ?? ""} onChange={(e) => setEditing({ ...editing, instructions: e.target.value })} className={`${input} h-auto py-3`} />
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm sm:col-span-2">
            <input type="checkbox" checked={Boolean(editing.isDefault)} onChange={(e) => setEditing({ ...editing, isDefault: e.target.checked })} className="h-5 w-5 accent-[var(--color-ink)]" />
            {tx("ძირითადი მისამართი", "Default address")}
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className="min-h-12 rounded-full bg-buy px-6 font-semibold text-night hover:bg-buy-600">{tx("შენახვა", "Save")}</button>
            <button type="button" onClick={() => setEditing(null)} className="min-h-12 rounded-full px-5 font-semibold text-ink-2 hover:bg-paper-2">{tx("გაუქმება", "Cancel")}</button>
          </div>
        </form>
      ) : addresses.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-line p-6 text-center text-sm">
          <PinIcon size={24} className="mx-auto text-ink-3" />
          <p className="mt-2 font-semibold">{tx("მისამართი ჯერ არ გაქვს შენახული", "No saved addresses yet")}</p>
          <p className="mt-1 text-ink-3">{tx("დაამატე და შემდეგ შეკვეთაზე ავტომატურად შეივსება.", "Add one and checkout fills it in for you next time.")}</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {addresses.map((a) => (
            <li key={a.id} className="flex items-start gap-3 rounded-2xl border border-line p-4 text-sm">
              <PinIcon size={18} className="mt-0.5 shrink-0 text-azul" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">
                  {a.label} {a.isDefault && <span className="ml-1 rounded-full bg-mint-50 px-2 py-0.5 text-[11px] font-semibold text-leaf">{tx("ძირითადი", "Default")}</span>}
                </p>
                <p className="mt-0.5 text-ink-2">
                  {DISTRICTS.find((d) => d.id === a.districtId)?.name[lang]}, {a.street} {a.building}
                  {a.apartment ? `, ${tx("ბ.", "apt.")} ${a.apartment}` : ""}
                </p>
                {a.instructions && <p className="mt-0.5 text-ink-3">{a.instructions}</p>}
              </div>
              <div className="flex shrink-0 gap-1">
                <button type="button" onClick={() => { setErrors({}); setEditing(a); }} className="min-h-11 rounded-full px-3 font-semibold text-azul hover:bg-sky-50">{tx("რედაქტირება", "Edit")}</button>
                <button type="button" onClick={() => remove(a)} className="grid h-11 w-11 place-items-center rounded-full text-ink-3 hover:bg-rose-50 hover:text-carmine" aria-label={`${tx("წაშლა", "Delete")}: ${a.label}`}>
                  <TrashIcon size={17} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function WishlistPage() {
  const { wishlist, hydrated, t, tx } = useStore();
  const products = wishlist.map(getProduct).filter((p): p is Product => Boolean(p));
  return (
    <AccountShell title={t.wishlist}>
      {!hydrated ? (
        <div className="skeleton h-64 rounded-[28px]" aria-hidden="true" />
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[28px] border border-dashed border-line bg-card px-6 py-14 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-rose-50 text-carmine"><HeartIcon size={28} /></span>
          <p className="font-display text-xl font-bold">{tx("სურვილების სია ცარიელია", "Your wishlist is empty")}</p>
          <p className="text-sm text-ink-3">{tx("დააჭირე გულს ნებისმიერ პროდუქტზე და აქ შეინახება.", "Tap the heart on any product to save it here.")}</p>
          <Link href="/popular" className="mt-1 inline-flex min-h-12 items-center rounded-full bg-buy px-6 font-semibold text-night hover:bg-buy-600">{tx("პოპულარული პროდუქტები", "Popular products")}</Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {products.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
        </ul>
      )}
    </AccountShell>
  );
}

export function OrdersPage() {
  const { orders, hydrated, lang, tx } = useStore();
  const now = useNow();
  return (
    <AccountShell title={tx("შეკვეთები", "Orders")}>
      {!hydrated ? (
        <div className="skeleton h-64 rounded-[28px]" aria-hidden="true" />
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[28px] border border-dashed border-line bg-card px-6 py-14 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-sky-50 text-azul"><CartIcon size={28} /></span>
          <p className="font-display text-xl font-bold">{tx("შეკვეთები ჯერ არ გაქვს", "No orders yet")}</p>
          <p className="text-sm text-ink-3">{tx("გაფორმებული შეკვეთები და მათი სტატუსი აქ გამოჩნდება.", "Your orders and their status will appear here.")}</p>
          <Link href="/deals" className="mt-1 inline-flex min-h-12 items-center rounded-full bg-buy px-6 font-semibold text-night hover:bg-buy-600">{tx("დღის შეთავაზებები", "Today's deals")}</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/account/orders/${o.id}`} className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-[20px] border border-line bg-card p-4 transition hover:border-ink-3 hover:shadow-card sm:p-5">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{o.id}</p>
                  <p className="text-sm text-ink-3">
                    {new Date(o.createdAt).toLocaleString(lang === "ka" ? "ka-GE" : "en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} · {o.items.reduce((n, i) => n + i.quantity, 0)} {tx("ნივთი", "items")}
                  </p>
                </div>
                <StatusPill order={o} now={now} />
                <span className="font-bold text-ink">{formatPrice(o.total, lang)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}
