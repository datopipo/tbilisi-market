import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const metadata: Metadata = {
  title: "კურიერები · ადმინისტრირება",
  robots: { index: false, follow: false },
};

export default function DispatchPage() {
  return <AdminDashboard initialView="Dispatch" />;
}
