import { Suspense } from "react";
import { CollectionListing, ListingSkeleton } from "@/components/listing/Listings";

export const metadata = { title: "დამზადებულია საქართველოში" };

export default function Page() {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <CollectionListing collection="georgian" />
    </Suspense>
  );
}
