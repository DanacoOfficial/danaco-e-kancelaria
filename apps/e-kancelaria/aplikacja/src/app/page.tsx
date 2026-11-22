// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import MobileCtaBar from "@/components/ui/MobileCtaBar";
import { faqItems } from "@/data/faq";
import { faqPageSchema, ORGANIZACJA_ID } from "@/lib/schema";

// Above the fold — static imports
import HeroSection from "@/components/landing/HeroSection";
import HowItWorks from "@/components/landing/HowItWorks";
import HomeSzukaj from "@/components/landing/HomeSzukaj";
import PrzepisyWSprawach from "@/components/seo/PrzepisyWSprawach";
import WazneStrony from "@/components/landing/WazneStrony";
import SekcjaAnimacji from "@/components/media/SekcjaAnimacji";
import FilmMarki from "@/components/media/FilmMarki";
import { animacje, filmy } from "@/data/media";
import { KROTKO_CZAS_ANALIZY, POCZATEK_LICZENIA } from "@/data/czas-realizacji";
import { NAJTANSZY_PAKIET, NAJTANSZY_PAKIET_Z_PISMEM, PLANY_CENY } from "@/data/plans";

// Below the fold — lazy loaded
const WhatYouGet    = dynamic(() => import("@/components/landing/WhatYouGet"));
const ForYouIf      = dynamic(() => import("@/components/landing/ForYouIf"));
const CaseTypesGrid = dynamic(() => import("@/components/landing/CaseTypesGrid"));
const Pricing       = dynamic(() => import("@/components/landing/Pricing"));
const SecuritySection = dynamic(() => import("@/components/landing/SecuritySection"));
const LocalSeoLinks = dynamic(() => import("@/components/landing/LocalSeoLinks"));
const FAQSection    = dynamic(() => import("@/components/landing/FAQSection"));
const FinalCTA      = dynamic(() => import("@/components/landing/FinalCTA"));


export const metadata: Metadata = {
  // Strona glowna nie dostaje sufiksu z szablonu layoutu (zmierzone 04.09), wiec marka jawnie.
  // Marka na początku tytułu: strona główna była na pozycjach 65–96 dla własnej nazwy (SEO-N1).
  title: { absolute: "e-kancelaria.app — Kancelaria pomocy prawnej online" },
  description:
    `Pomoc prawna online: sprzeciw od nakazu zapłaty, pozew o rozwód, alimenty, spadek. Analiza od ${NAJTANSZY_PAKIET.price} zł netto, pismo od ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto, wynik ${KROTKO_CZAS_ANALIZY}.`,
  alternates: { canonical: "https://e-kancelaria.app" },
  openGraph: {
    title: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    description:
      `Gotowe pismo procesowe — ${KROTKO_CZAS_ANALIZY} ${POCZATEK_LICZENIA}. Rozwód, alimenty, nakaz zapłaty, podział majątku, analiza umów — bez wizyty u prawnika.`,
    url: "https://e-kancelaria.app",
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "website",
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "e-kancelaria.app — Kancelaria pomocy prawnej online" }],
  },
};

// Dane usługi tylko tutaj; organizacja i witryna są w layoucie (P-15).
const legalServiceSchema = {
  "@context": "https://schema.org",
  "@type": "LegalService",
  "@id": "https://e-kancelaria.app/#usluga",
  name: "e-kancelaria.app",
  description: "Kancelaria pomocy prawnej online — analiza dokumentów, strategia działania i gotowe pisma procesowe",
  serviceType: ["Analiza prawna online", "Projekt pisma procesowego", "Baza przepisów DanacoLex"],
  // Frazy w danych strukturalnych, nie w treści strony (decyzja właściciela R47): nazwy alternatywne, tematy i zasięg.
  alternateName: ["Kancelaria pomocy prawnej online", "Pomoc prawna online", "Analiza prawna online"],
  slogan: "Kancelaria pomocy prawnej online",
  knowsAbout: ["sprzeciw od nakazu zapłaty", "pozew o rozwód", "pozew o zapłatę", "pozew o alimenty", "odrzucenie spadku", "zachowek", "odwołanie od wypowiedzenia",
    "skarga na komornika", "wezwanie do zapłaty", "reklamacja towaru", "kodeksy i akty prawne online", "orzeczenia sądowe"],
  url: "https://e-kancelaria.app",
  image: "https://e-kancelaria.app/logo-512.png",
  provider: { "@id": ORGANIZACJA_ID },
  // Adres siedziby spółki: te same dane co w węźle Organization (layout.tsx).
  address: { "@type": "PostalAddress", streetAddress: "ul. gen. J. Hallera 81", addressLocality: "Cieszyn", postalCode: "43-400", addressCountry: "PL" },
  priceRange: `${NAJTANSZY_PAKIET.price}–${PLANY_CENY[PLANY_CENY.length - 1]} PLN netto`,
  areaServed: [
    { "@type": "Country", name: "PL" },
    ...["Warszawa", "Kraków", "Wrocław", "Poznań", "Gdańsk", "Łódź", "Katowice", "Szczecin", "Lublin", "Bydgoszcz", "Białystok", "Częstochowa", "Toruń", "Gdynia", "Radom"]
      .map((name) => ({ "@type": "City", name })),
  ],
  availableLanguage: "pl",
};

export default function HomePage() {
  const faqLd = faqPageSchema(faqItems.map((item) => ({ question: item.q, answer: item.a })));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(legalServiceSchema) }}
      />
      <Navbar />
      <main id="main-content">
        <HeroSection />
        <HowItWorks />
        <WhatYouGet />
        <SekcjaAnimacji animacja={animacje.pismoZSadu} />
        <HomeSzukaj />
        <ForYouIf />
        <CaseTypesGrid />
        <Pricing />
        <SecuritySection />
        <LocalSeoLinks />
        <PrzepisyWSprawach className="py-16 lg:py-20" />
        <WazneStrony />
        <FilmMarki film={filmy.film30} naglowek="Zobacz, jak to działa – film 30 sekund" />
        <FAQSection />
        <FinalCTA />
      </main>
      <Footer />
      <MobileCtaBar />
    </>
  );
}
