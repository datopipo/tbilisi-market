"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { Overlay } from "@/components/ui/Overlay";
import { CloseIcon } from "@/components/ui/icons";

type Status = { kind: "loading" } | { kind: "guest"; google: boolean } | { kind: "signedIn"; email: string } | { kind: "unavailable" };
type Mode = "signin" | "signup";

/** Google's "G", as its sign-in branding guidelines require on a "Sign in with Google" button. */
function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/**
 * The navbar's account pop-up. Guests get sign in (Google or email) and sign up;
 * signed-in customers get their orders, wishlist and sign out.
 */
export function AccountModal({ open, onClose, notice }: { open: boolean; onClose: () => void; notice?: string }) {
  const { tx } = useStore();
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [mode, setMode] = useState<Mode>("signin");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    let active = true;
    setStatus({ kind: "loading" });
    fetch("/api/commerce/account", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const data = await r.json();
        if (!active) return;
        setStatus(typeof data.email === "string" && data.email ? { kind: "signedIn", email: data.email } : { kind: "guest", google: Boolean(data.google) });
      })
      .catch(() => active && setStatus({ kind: "unavailable" }));
    return () => { active = false; };
  }, [open]);

  async function send(body?: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/commerce/account", {
        method: body ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (r.status === 401) throw new Error(tx("ელფოსტა ან პაროლი არასწორია.", "Incorrect email or password."));
        if (r.status === 409) throw new Error(tx("ამ ელფოსტით ანგარიში უკვე არსებობს. სცადე შესვლა.", "An account with this email already exists. Try signing in."));
        if (r.status === 429) throw new Error(tx("ძალიან ბევრი მცდელობა. სცადე ცოტა ხანში.", "Too many attempts. Try again in a little while."));
        throw new Error(data.error || tx("ვერ მოხერხდა. სცადე თავიდან.", "That didn't work. Try again."));
      }
      // The session changed: drop this browser's copies so the account's own data loads.
      for (const key of ["tm:profile", "tm:addresses", "tm:orders", "tm:wishlist", "tm:market", "tm:recent"]) localStorage.removeItem(key);
      sessionStorage.removeItem("tm:checkout-request");
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : tx("კავშირი ვერ დამყარდა.", "Couldn't connect."));
      setBusy(false);
    }
  }

  const signup = mode === "signup";
  const field = "mt-1.5 block h-12 w-full rounded-2xl border border-line bg-card px-4 text-base outline-none transition focus:border-plum focus:ring-4 focus:ring-plum/15";

  return (
    <Overlay open={open} onClose={onClose} labelledBy="account-modal-title" variant="dialog">
      <div className="relative w-full px-6 pb-7 pt-6 sm:px-8 sm:pb-8">
        <button type="button" onClick={onClose} className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full hover:bg-paper-2" aria-label={tx("დახურვა", "Close")}>
          <CloseIcon />
        </button>

        {status.kind === "signedIn" ? (
          <>
            <h2 id="account-modal-title" className="pr-10 font-display text-2xl font-bold text-plum">{tx("შენი ანგარიში", "Your account")}</h2>
            <p className="mt-1 break-all text-sm text-ink-2">{status.email}</p>
            <nav className="mt-6 grid gap-2" aria-label={tx("ანგარიში", "Account")}>
              <Link href="/account/orders" onClick={onClose} className="flex min-h-12 items-center rounded-2xl border border-line px-4 font-semibold hover:border-plum hover:text-plum">{tx("ჩემი შეკვეთები", "My orders")}</Link>
              <Link href="/account/wishlist" onClick={onClose} className="flex min-h-12 items-center rounded-2xl border border-line px-4 font-semibold hover:border-plum hover:text-plum">{tx("სურვილების სია", "Wishlist")}</Link>
            </nav>
            {error && <p role="alert" className="mt-4 text-sm text-carmine">{error}</p>}
            <button type="button" disabled={busy} onClick={() => void send()} className="mt-6 h-12 w-full rounded-full border border-plum/30 font-semibold text-plum hover:border-plum hover:bg-blush-3 disabled:opacity-50">
              {busy ? "…" : tx("გასვლა", "Sign out")}
            </button>
          </>
        ) : (
          <>
            <h2 id="account-modal-title" className="pr-10 font-display text-2xl font-bold text-plum">
              {signup ? tx("ანგარიშის შექმნა", "Create an account") : tx("შესვლა", "Sign in")}
            </h2>
            <p className="mt-1 text-sm text-ink-3">
              {signup ? tx("შეკვეთები ყველა მოწყობილობაზე გამოგიჩნდება.", "See your orders on every device.") : tx("შედი, რომ შეკვეთებს ნებისმიერი მოწყობილობიდან უყურო.", "Sign in to follow your orders from any device.")}
            </p>

            {notice && <p role="status" className="mt-4 rounded-2xl bg-ochre-50 px-4 py-3 text-sm text-ink-2">{notice}</p>}

            {/* Sign in / sign up switch */}
            <div className="mt-5 grid grid-cols-2 rounded-full bg-paper-2 p-1" role="tablist" aria-label={tx("შესვლა ან რეგისტრაცია", "Sign in or sign up")}>
              {(["signin", "signup"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => { setMode(m); setError(""); }}
                  className={`h-10 rounded-full text-sm font-semibold transition ${mode === m ? "bg-card text-plum shadow-card" : "text-ink-2 hover:text-plum"}`}
                >
                  {m === "signin" ? tx("შესვლა", "Sign in") : tx("რეგისტრაცია", "Sign up")}
                </button>
              ))}
            </div>

            {status.kind === "unavailable" ? (
              <p role="status" className="mt-6 rounded-2xl bg-ochre-50 px-4 py-3 text-sm text-ink-2">
                {tx("ანგარიშები დროებით მიუწვდომელია. კალათა და შეკვეთა სტუმრადაც მუშაობს.", "Accounts are temporarily unavailable. Your cart and checkout still work as a guest.")}
              </p>
            ) : (
              <>
                {/* Google */}
                {status.kind === "guest" && status.google ? (
                  <a href="/api/commerce/google" className="mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-full border border-line bg-card font-semibold text-ink hover:border-plum hover:bg-blush-3">
                    <GoogleG /> {signup ? tx("რეგისტრაცია Google-ით", "Sign up with Google") : tx("შესვლა Google-ით", "Sign in with Google")}
                  </a>
                ) : (
                  <button type="button" disabled className="mt-6 flex h-12 w-full cursor-not-allowed items-center justify-center gap-3 rounded-full border border-line bg-card font-semibold text-ink-3 opacity-70" aria-describedby="google-soon">
                    <GoogleG /> {tx("შესვლა Google-ით", "Sign in with Google")}
                    <span id="google-soon" className="text-xs font-normal">{status.kind === "loading" ? "" : tx("(მალე)", "(soon)")}</span>
                  </button>
                )}

                <div className="my-5 flex items-center gap-3 text-xs text-ink-3" aria-hidden="true">
                  <span className="h-px flex-1 bg-line" />{tx("ან ელფოსტით", "or with email")}<span className="h-px flex-1 bg-line" />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void send({ action: signup ? "register" : "login", email: f.get("email"), password: f.get("password") });
                  }}
                  className="grid gap-4"
                >
                  <label className="text-sm font-medium text-ink-2">
                    {tx("ელფოსტა", "Email")}
                    <input className={field} type="email" name="email" autoComplete="email" inputMode="email" required maxLength={254} />
                  </label>
                  <label className="text-sm font-medium text-ink-2">
                    {tx("პაროლი", "Password")}
                    <input
                      key={mode}
                      className={field}
                      type="password"
                      name="password"
                      required
                      minLength={signup ? 12 : 1}
                      maxLength={256}
                      autoComplete={signup ? "new-password" : "current-password"}
                      aria-describedby={signup ? "password-hint" : undefined}
                    />
                    {signup && <span id="password-hint" className="mt-1.5 block text-xs font-normal text-ink-3">{tx("მინიმუმ 12 სიმბოლო", "At least 12 characters")}</span>}
                  </label>
                  {error && <p role="alert" className="text-sm text-carmine">{error}</p>}
                  <button disabled={busy || status.kind === "loading"} className="h-12 rounded-full bg-buy font-semibold text-night hover:bg-buy-600 disabled:opacity-50">
                    {busy ? "…" : signup ? tx("ანგარიშის შექმნა", "Create account") : tx("შესვლა", "Sign in")}
                  </button>
                </form>
                <p className="mt-4 text-xs text-ink-3">{tx("ამ ბრაუზერში სტუმრად გაფორმებული შეკვეთები ანგარიშს დაემატება.", "Orders you placed as a guest in this browser are added to the account.")}</p>
              </>
            )}
          </>
        )}
      </div>
    </Overlay>
  );
}
