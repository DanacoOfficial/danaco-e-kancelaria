// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import { jsonLdString } from "@/lib/schema";
import { NAJTANSZY_PAKIET, NAJTANSZY_PAKIET_Z_PISMEM, planPoId } from "@/data/plans";
import { faqCennikaSchema, katalogOfertCennika } from "./dane-strukturalne";

const OD_ANALIZY = `od ${NAJTANSZY_PAKIET.price} zł netto`;
const PISMO = `gotowe pismo procesowe od ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto`;
const KOMPLEKSOWA = planPoId("pakiet-sprawy");

export const metadata: Metadata = {
  // Z sufiksem szablonu („| e-kancelaria.app”) tytuł mieści się w ok. 60 znakach wyniku wyszukiwania.
  title: `Cennik — analiza ${OD_ANALIZY}`,
  description: `Ile kosztuje analiza prawna online? Analiza ${OD_ANALIZY}, ${PISMO}, ${KOMPLEKSOWA.name} ${KOMPLEKSOWA.price} zł netto. Jednorazowa opłata, bez subskrypcji.`,
  alternates: { canonical: "https://e-kancelaria.app/cennik" },
  openGraph: {
    title: `Cennik — analiza prawna ${OD_ANALIZY}`,
    description: `Analiza ${OD_ANALIZY}, ${PISMO}, ${KOMPLEKSOWA.name} ${KOMPLEKSOWA.price} zł netto. Jednorazowa opłata.`,
    url: "https://e-kancelaria.app/cennik",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "Cennik pomocy prawnej online — e-kancelaria.app" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `Cennik — analiza prawna ${OD_ANALIZY}`,
    description: `Analiza ${OD_ANALIZY}. Pismo procesowe od ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto. Jednorazowa opłata.`,
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

export default function CennikLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Cennik", url: "/cennik" }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqCennikaSchema()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(katalogOfertCennika()) }} />
      {children}
    </>
  );
}
