import type { Metadata } from "next";
import { Suspense } from "react";
import { StoreProducts } from "@/components/store/StoreProducts";

export const metadata: Metadata = { title: "პროდუქტები" };

export default function StoreProductsPage() {
  return (
    <Suspense fallback={null}>
      <StoreProducts />
    </Suspense>
  );
}
