import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import HomeLegalHubController from "@/components/layout/HomeLegalHubController";
import MobileCtaBar from "@/components/ui/MobileCtaBar";
import { faqItems } from "@/data/faq";
import { faqPageSchema } from "@/lib/schema";

// Above the fold — static imports
import HeroSection from "@/components/landing/HeroSection";
import HowItWorks from "@/components/landing/HowItWorks";
import HomeSzukaj from "@/components/landing/HomeSzukaj";

// Below the fold — lazy loaded
const WhatYouGet    = dynamic(() => import("@/components/landing/WhatYouGet"));
const ForYouIf      = dynamic(() => import("@/components/landing/ForYouIf"));
const CaseTypesGrid = dynamic(() => import("@/components/landing/CaseTypesGrid"));
const Pricing       = dynamic(() => import("@/components/landing/Pricing"));
const SecuritySection = dynamic(() => import("@/components/landing/SecuritySection"));
const SocialProof   = dynamic(() => import("@/components/landing/SocialProof"));
const LocalSeoLinks = dynamic(() => import("@/components/landing/LocalSeoLinks"));
const FAQSection    = dynamic(() => import("@/components/landing/FAQSection"));
const FinalCTA      = dynamic(() => import("@/components/landing/FinalCTA"));


export const metadata: Metadata = {
  title: "Pomoc prawna online",
  description:
    "Pomoc prawna online w całej Polsce. Pozew, rozwód, alimenty, sprzeciw od nakazu zapłaty, analiza umów. Gotowe pismo procesowe w 15 minut od 149 zł. Bez rejestracji.",
  alternates: { canonical: "https://e-kancelaria.app" },
  openGraph: {
    title: "Pomoc prawna online",
    description:
      "Gotowe pismo procesowe w 15 minut. Rozwód, alimenty, nakaz zapłaty, podział majątku, analiza umów — bez wizyty u prawnika.",
    url: "https://e-kancelaria.app",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "e-kancelaria.app — Pomoc prawna online" }],
  },
};

export default function HomePage() {
  const faqLd = faqPageSchema(faqItems.map((item) => ({ question: item.q, answer: item.a })));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />
      <Navbar />
      <main id="main-content">
        <HeroSection />
        {/* Wyszukiwarka bazy prawa zaraz pod naglowkiem glownym. Wczesniej byla
            czwarta w kolejnosci, miedzy sekcjami opisujacymi usluge — a jest
            narzedziem o wartosci porownywalnej z cala reszta serwisu. */}
        <HowItWorks />
        <WhatYouGet />
        <HomeSzukaj />
        <ForYouIf />
        <CaseTypesGrid />
        <Pricing />
        <SecuritySection />
        <SocialProof />
        <LocalSeoLinks />
        <FAQSection />
        <FinalCTA />
      </main>
      <Footer />
      <HomeLegalHubController />
      <MobileCtaBar />
    </>
  );
}
