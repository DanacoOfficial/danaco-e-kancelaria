// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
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
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    // Obraz udostępnienia jak na pozostałych stronach sprzedażowych (kontrola SEO 12.10.2026: brak og:image na /zgloszenie).
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "e-kancelaria.app — Pomoc prawna online" }],
  },
};

export default function ZgloszenieLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
