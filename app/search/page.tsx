import { Suspense } from "react";
import { ListingSkeleton, SearchListing } from "@/components/listing/Listings";

export const metadata = { title: "ძიება" };

export default function SearchPage() {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <SearchListing />
    </Suspense>
  );
}
