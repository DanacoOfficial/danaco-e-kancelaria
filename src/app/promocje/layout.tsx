import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Promocje — demo 0 zł, −50% i 10. sprawa za 1 zł",
  description:
    "Zamów darmową analizę demo, każda 5. sprawa za pół ceny, każda 10. za symboliczną złotówkę. Konto zakładasz jednym kliknięciem — bez hasła, bez haczyków.",
  alternates: { canonical: "https://e-kancelaria.app/promocje" },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: "Promocje — e-kancelaria.app | Darmowe demo + program lojalnościowy",
    description:
      "Pierwsza analiza gratis (demo). Co 5. sprawa −50%, co 10. sprawa za 1 zł. Bez subskrypcji, bez zobowiązań.",
    url: "https://e-kancelaria.app/promocje",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
  },
};

export default function PromocjeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
