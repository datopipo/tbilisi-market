import { Suspense } from "react";
import { CollectionListing, ListingSkeleton } from "@/components/listing/Listings";

export const metadata = { title: "პოპულარული პროდუქტები" };

export default function Page() {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <CollectionListing collection="popular" />
    </Suspense>
  );
}
