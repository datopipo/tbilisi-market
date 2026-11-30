import type { Metadata } from "next";
import { StoreShell } from "@/components/store/StoreShell";

export const metadata: Metadata = {
  title: { default: "გამყიდველის დაფა", template: "%s · გამყიდველის დაფა" },
  robots: { index: false, follow: false },
};

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return <StoreShell>{children}</StoreShell>;
}
