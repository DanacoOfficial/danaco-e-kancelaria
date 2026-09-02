import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Promocje i program lojalnościowy — demo za darmo, −50% i 10. sprawa za 1 zł",
  description:
    "Zamów darmową analizę demo, każda 5. sprawa za pół ceny, każda 10. za symboliczną złotówkę. Konto zakładasz jednym kliknięciem — bez hasła, bez haczyków.",
  alternates: { canonical: "https://e-kancelaria.app/promocje" },
  openGraph: {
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
