import type { Metadata } from "next";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";

export const metadata: Metadata = {
  // Z sufiksem szablonu („| e-kancelaria.app”) tytuł mieści się w ok. 60 znakach wyniku wyszukiwania.
  title: "Cennik 2026 — analiza od 149 zł netto",
  description: "Ile kosztuje analiza prawna online? Analiza od 149 zł netto, gotowe pismo procesowe od 399 zł netto, Pakiet Sprawy 549 zł netto. Jednorazowa opłata, bez subskrypcji.",
  alternates: { canonical: "https://e-kancelaria.app/cennik" },
  openGraph: {
    title: "Cennik 2026 — analiza prawna od 149 zł netto",
    description: "Analiza od 149 zł netto, gotowe pismo procesowe od 399 zł netto, Pakiet Sprawy 549 zł netto. Jednorazowa opłata.",
    url: "https://e-kancelaria.app/cennik",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "Cennik pomocy prawnej online — e-kancelaria.app" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Cennik 2026 — analiza prawna od 149 zł netto",
    description: "Analiza od 149 zł netto. Pismo procesowe od 399 zł netto. Jednorazowa opłata.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

export default function CennikLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Cennik", url: "/cennik" }]} />
      {children}
    </>
  );
}
