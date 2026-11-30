import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InfoPage } from "@/components/info/InfoPage";
import { INFO_KEYS, INFO_PAGES } from "@/lib/pages";

type Params = { params: Promise<{ slug: string[] }> };

/** Help and company pages: /help/delivery, /about, /terms … Anything else is a 404. */
export function generateStaticParams() {
  return INFO_KEYS.map((k) => ({ slug: k.split("/") }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const page = INFO_PAGES[slug.join("/")];
  return { title: page ? page.title.ka : "გვერდი ვერ მოიძებნა" };
}

export default async function Page({ params }: Params) {
  const { slug } = await params;
  const key = slug.join("/");
  if (!INFO_PAGES[key]) notFound();
  return <InfoPage pageKey={key} />;
}
