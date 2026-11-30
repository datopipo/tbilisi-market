import type { Metadata } from "next";
import { StoreSettings } from "@/components/store/StorePages";

export const metadata: Metadata = { title: "მაღაზიის პარამეტრები" };

export default function StoreSettingsPage() {
  return <StoreSettings />;
}
