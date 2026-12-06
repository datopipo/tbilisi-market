"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useStore } from "@/components/providers/StoreProvider";

type AccountState = { kind: "loading" } | { kind: "signedIn"; email: string } | { kind: "guest" } | { kind: "unavailable" };

/**
 * Account pages work for guests too: the wishlist lives in the browser and guest orders are tied
 * to this browser's checkout cookie. Signing in is offered, not required. It keeps orders across
 * devices, and orders placed as a guest in this browser move into the account.
 */
export function CustomerAccess({ children }: { children: ReactNode }) {
  const { tx, sharedCommerce, commerceReady } = useStore();
  const [account, setAccount] = useState<AccountState>({ kind: "loading" });
  const [open, setOpen] = useState(false);
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!commerceReady) return;
    if (!sharedCommerce) { setAccount({ kind: "guest" }); return; }
    let active = true;
    fetch("/api/commerce/account", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const email = (await r.json()).email;
        if (active) setAccount(typeof email === "string" && email ? { kind: "signedIn", email } : { kind: "guest" });
      })
      .catch(() => { if (active) setAccount({ kind: "unavailable" }); });
    return () => { active = false; };
  }, [commerceReady, sharedCommerce]);

  async function submit(body?: Record<string, unknown>) {
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/commerce/account", { method: body ? "POST" : "DELETE", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || tx("ვერ მოხერხდა. სცადეთ თავიდან.", "That didn't work. Try again."));
      // The session changed: clear this browser's copies so the account's data is loaded fresh.
      for (const key of ["tm:profile", "tm:addresses", "tm:orders", "tm:wishlist", "tm:market", "tm:recent"]) localStorage.removeItem(key);
      sessionStorage.removeItem("tm:checkout-request");
      window.location.replace("/account/orders");
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : tx("კავშირი ვერ დამყარდა.", "Couldn't connect."));
      setBusy(false);
    }
  }

  let bar: ReactNode = null;
  if (account.kind === "signedIn") {
    bar = <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-sm">
      <span className="text-ink-2">{account.email}</span>
      <button type="button" className="min-h-11 font-semibold text-azul hover:underline" disabled={busy} onClick={() => void submit()}>{tx("გასვლა", "Sign out")}</button>
      {error && <p role="alert" className="w-full text-right text-carmine">{error}</p>}
    </div>;
  } else if (account.kind === "unavailable") {
    bar = <p role="status" className="rounded-2xl bg-ochre-50 px-4 py-3 text-sm text-ochre-700">{tx("ანგარიშის სერვისი დროებით მიუწვდომელია. ამ ბრაუზერში შენახული მონაცემები ჩანს ქვემოთ.", "The account service is temporarily unavailable. Data saved in this browser is shown below.")}</p>;
  } else if (account.kind === "guest" && sharedCommerce) {
    bar = <div className="rounded-2xl border border-line bg-card px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-ink-2">{tx("სტუმრად ხართ. შედით, რომ შეკვეთები სხვა მოწყობილობაზეც ნახოთ.", "You're browsing as a guest. Sign in to see your orders on other devices too.")}</p>
        <button type="button" aria-expanded={open} className="min-h-11 font-semibold text-azul hover:underline" onClick={() => setOpen(!open)}>{tx("შესვლა / რეგისტრაცია", "Sign in / Create account")}</button>
      </div>
      {open && <form className="mt-3 grid gap-3 sm:max-w-md" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void submit({ action: register ? "register" : "login", email: f.get("email"), password: f.get("password") }); }}>
        <h2 className="font-semibold">{register ? tx("რეგისტრაცია", "Create account") : tx("ანგარიშში შესვლა", "Sign in")}</h2>
        <label className="grid gap-1">{tx("ელფოსტა", "Email")}<input className="min-h-11 rounded-xl border border-line px-3" type="email" name="email" autoComplete="email" required maxLength={254} /></label>
        <label className="grid gap-1">{tx("პაროლი", "Password")}<input className="min-h-11 rounded-xl border border-line px-3" name="password" type="password" required minLength={register ? 12 : 1} maxLength={256} autoComplete={register ? "new-password" : "current-password"} aria-describedby={register ? "pw-hint" : undefined} />{register && <small id="pw-hint" className="text-ink-3">{tx("მინიმუმ 12 სიმბოლო", "At least 12 characters")}</small>}</label>
        {error && <p role="alert" className="text-carmine">{error}</p>}
        <div className="flex flex-wrap items-center gap-4">
          <button className="min-h-11 rounded-full bg-ink px-5 font-semibold text-white disabled:opacity-50" disabled={busy}>{busy ? "…" : register ? tx("ანგარიშის შექმნა", "Create account") : tx("შესვლა", "Sign in")}</button>
          <button type="button" className="min-h-11 text-azul hover:underline" disabled={busy} onClick={() => { setRegister(!register); setError(""); }}>{register ? tx("უკვე მაქვს ანგარიში", "I already have an account") : tx("ახალი ანგარიშის შექმნა", "Create a new account")}</button>
        </div>
        <p className="text-xs text-ink-3">{tx("ამ ბრაუზერში სტუმრად გაფორმებული შეკვეთები ანგარიშს დაემატება.", "Orders placed as a guest in this browser will be added to the account.")}</p>
      </form>}
    </div>;
  }

  return <>
    {bar && <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">{bar}</div>}
    {children}
  </>;
}
