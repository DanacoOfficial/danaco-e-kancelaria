import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cennik 2026 — ile kosztuje analiza prawna online (od 99 zł)",
  description: "Ile kosztuje analiza prawna online? Demo 0 zł, analiza od 99 zł, gotowe pismo procesowe od 249 zł, Pakiet Sprawy 449 zł. Jednorazowa opłata, bez subskrypcji.",
  alternates: { canonical: "https://e-kancelaria.app/cennik" },
  openGraph: {
    title: "Cennik 2026 — ile kosztuje analiza prawna online (od 99 zł)",
    description: "Demo 0 zł, analiza od 99 zł, gotowe pismo procesowe od 249 zł, Pakiet Sprawy 449 zł. Jednorazowa opłata.",
    url: "https://e-kancelaria.app/cennik",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "Cennik pomocy prawnej online — e-kancelaria.app" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Cennik 2026 — analiza prawna od 99 zł",
    description: "Demo 0 zł. Analiza od 99 zł. Pismo procesowe od 249 zł. Jednorazowa opłata.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

export default function CennikLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
