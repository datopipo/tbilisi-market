import { OrderDetail } from "@/components/checkout/OrderDetail";

export const metadata = { title: "შეკვეთის სტატუსი", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetail id={decodeURIComponent(id)} inAccount />;
}
