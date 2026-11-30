"use client";

import { useStore } from "@/components/providers/StoreProvider";
import type { Collection } from "@/lib/listing";
import { ancestors, childrenOf, getNode } from "@/lib/taxonomy";
import { ListingPage } from "./ListingPage";

export function CategoryListing({ id }: { id: string }) {
  const { lang, tx } = useStore();
  const node = getNode(id)!;
  const chain = ancestors(id);
  const subs = childrenOf(id);
  return (
    <ListingPage
      title={node.name[lang]}
      subtitle={subs.length ? subs.slice(0, 4).map((s) => s.name[lang]).join(", ") + (subs.length > 4 ? tx(" და სხვა", " and more") : "") : undefined}
      crumbs={chain.map((n, i) => ({ label: n.name[lang], href: i < chain.length - 1 ? `/category/${n.id}` : undefined }))}
      category={id}
    />
  );
}

export function CollectionListing({ collection }: { collection: Collection }) {
  const { tx } = useStore();
  const meta: Record<Collection, { title: string; subtitle: string }> = {
    deals: { title: tx("დღის შეთავაზებები", "Daily deals"), subtitle: tx("ფასდაკლებული პროდუქტები ყველა კატეგორიიდან", "Discounted products from every category") },
    popular: { title: tx("პოპულარული პროდუქტები", "Popular products"), subtitle: tx("რას ყიდულობენ თბილისში ამ კვირაში", "What Tbilisi is buying this week") },
    new: { title: tx("ახლად დამატებული", "New arrivals"), subtitle: tx("ახალი პროდუქტები ჩვენს კატალოგში", "The latest additions to our catalogue") },
    georgian: { title: tx("დამზადებულია საქართველოში", "Made in Georgia"), subtitle: tx("ქართველი ოსტატებისა და მწარმოებლების ნამუშევარი", "Work by Georgian makers and craftspeople") },
  };
  return <ListingPage title={meta[collection].title} subtitle={meta[collection].subtitle} crumbs={[{ label: meta[collection].title }]} collection={collection} />;
}

export function SearchListing() {
  const { tx } = useStore();
  return <ListingPage title={tx("ძიება", "Search")} crumbs={[{ label: tx("ძიება", "Search") }]} search />;
}

export function ListingSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6" aria-hidden="true">
      <div className="skeleton h-4 w-40 rounded" />
      <div className="skeleton mt-4 h-9 w-72 rounded-lg" />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton aspect-[3/4] rounded-[20px]" />)}
      </div>
    </div>
  );
}
