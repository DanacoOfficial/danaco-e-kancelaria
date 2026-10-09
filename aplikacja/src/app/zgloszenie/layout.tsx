import type { Metadata } from "next";
import { KROTKO_CZAS_ANALIZY, OPIS_CZASU_ANALIZY } from "@/data/czas-realizacji";

export const metadata: Metadata = {
  title: "Złóż zgłoszenie — analiza prawna online",
  description: `Wgraj dokumenty i opisz sprawę. Platforma przygotuje analizę prawną, strategię działania i gotowe pismo procesowe. ${OPIS_CZASU_ANALIZY}`,
  alternates: { canonical: "https://e-kancelaria.app/zgloszenie" },
  // Treść renderowana na serwerze; warianty z parametrami (?pakiet=, ?topic=) mają jeden adres canonical.
  robots: { index: true, follow: true },
  openGraph: {
    title: "Złóż zgłoszenie — e-kancelaria.app",
    description: `Wgraj dokumenty, opisz sprawę. Analiza prawna i gotowe pismo procesowe — ${KROTKO_CZAS_ANALIZY}.`,
    url: "https://e-kancelaria.app/zgloszenie",
  },
};

export default function ZgloszenieLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
