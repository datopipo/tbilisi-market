import type { Metadata, Viewport } from "next";
import { Noto_Sans_Georgian, Noto_Serif_Georgian } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import { StoreProvider } from "@/components/providers/StoreProvider";
import "./globals.css";

const sans = Noto_Sans_Georgian({
  subsets: ["georgian", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans-ge",
  display: "swap",
});

const serif = Noto_Serif_Georgian({
  subsets: ["georgian", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-serif-ge",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "თბილისი მარკეტი — ონლაინ მაღაზია სწრაფი მიტანით",
    template: "%s · თბილისი მარკეტი",
  },
  description:
    "ელექტრონიკა, სახლი, სილამაზე, მოდა და ქართული პროდუქტი — დღესვე მიტანით ვაკეში, საბურთალოზე, ვერაზე და თბილისის ყველა უბანში.",
  applicationName: "Tbilisi Market",
};

export const viewport: Viewport = {
  themeColor: "#fbf8f3",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ka" className={`${sans.variable} ${serif.variable}`}>
      <body className="min-h-dvh">
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
      </body>
    </html>
  );
}
