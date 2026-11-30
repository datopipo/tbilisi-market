"use client";

import { useStore } from "@/components/providers/StoreProvider";
import { CategoryGrid } from "./CategoryGrid";
import { DailyDeals } from "./DailyDeals";
import { DeliveryStrip, ValueProps } from "./DeliveryStrip";
import { HeroBanners, SidePromos } from "./HeroBanners";
import { LocalPicks, NewArrivals, PopularProducts, PromoPair, RecentlyViewed } from "./ProductSections";

export function HomePage() {
  const { t, lang } = useStore();
  return (
    <>
      <h1 className="sr-only">
        {t.brand} — {lang === "ka" ? "ონლაინ მაღაზია სწრაფი მიტანით თბილისში" : "online shopping with fast delivery in Tbilisi"}
      </h1>
      <HeroBanners />
      <ValueProps />
      <CategoryGrid />
      <DailyDeals />
      <SidePromos className="mx-auto mt-10 grid max-w-7xl px-4 sm:mt-16 sm:grid-cols-2 sm:px-6 lg:hidden" />
      <PromoPair />
      <PopularProducts />
      <NewArrivals />
      <DeliveryStrip />
      <LocalPicks />
      <RecentlyViewed />
    </>
  );
}
