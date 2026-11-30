import type { Metadata } from "next";
import { NewProduct } from "@/components/store/StoreProducts";

export const metadata: Metadata = { title: "ახალი პროდუქტი" };

export default function NewProductPage() {
  return <NewProduct />;
}
