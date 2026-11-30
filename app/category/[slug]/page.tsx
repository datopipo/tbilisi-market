import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryListing, ListingSkeleton } from "@/components/listing/Listings";
import { getNode, NODES } from "@/lib/taxonomy";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return NODES.map((n) => ({ slug: n.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const node = getNode(slug);
  return { title: node ? node.name.ka : "კატეგორია" };
}

export default async function CategoryPage({ params }: Params) {
  const { slug } = await params;
  if (!getNode(slug)) notFound();
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <CategoryListing id={slug} />
    </Suspense>
  );
}
