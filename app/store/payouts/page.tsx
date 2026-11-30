import type { Metadata } from "next";
import { StorePayouts } from "@/components/store/StorePages";

export const metadata: Metadata = { title: "ანგარიშსწორება" };

export default function StorePayoutsPage() {
  return <StorePayouts />;
}
