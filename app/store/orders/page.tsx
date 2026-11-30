import type { Metadata } from "next";
import { StoreOrders } from "@/components/store/StorePages";

export const metadata: Metadata = { title: "შეკვეთები" };

export default function StoreOrdersPage() {
  return <StoreOrders />;
}
