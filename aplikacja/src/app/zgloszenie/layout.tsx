import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Złóż zgłoszenie — analiza prawna online",
  description: "Wgraj dokumenty i opisz sprawę. Platforma przygotuje analizę prawną, strategię działania i gotowe pismo procesowe. Wynik w ~15 minut.",
  alternates: { canonical: "https://e-kancelaria.app/zgloszenie" },
  // Strona ma teraz tresc renderowana po stronie serwera (opis przebiegu,
  // pytania przed zamowieniem, dane strukturalne), wiec przestaje byc
  // pustym formularzem i moze trafic do wynikow. Warianty z parametrami
  // (?category=, ?pakiet=, ?topic=) sprowadza do jednego adresu canonical.
  robots: { index: true, follow: true },
  openGraph: {
    title: "Złóż zgłoszenie — e-kancelaria.app",
    description: "Wgraj dokumenty, opisz sprawę. Analiza prawna i gotowe pismo procesowe w ~15 minut.",
    url: "https://e-kancelaria.app/zgloszenie",
  },
};

export default function ZgloszenieLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
