"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { GeorgianOnly } from "@/components/providers/StoreProvider";
import { QuickView } from "@/components/product/QuickView";
import { Toaster } from "@/components/ui/Toaster";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { MiniCart } from "./MiniCart";

/** Back-office routes (/admin, /store) bring their own chrome and are Georgian only. */
export function isBackOffice(path: string | null) {
  return !!path && /^\/(admin|store)(\/|$)/.test(path);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (isBackOffice(pathname)) {
    return (
      <GeorgianOnly>
        {children}
        <Toaster />
      </GeorgianOnly>
    );
  }
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        {children}
      </main>
      <Footer />
      <MiniCart />
      <QuickView />
      <Toaster />
    </>
  );
}
