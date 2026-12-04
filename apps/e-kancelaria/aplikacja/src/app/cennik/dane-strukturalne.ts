// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Dane strukturalne /cennik: FAQPage z tej samej tablicy co widok i OfferCatalog z pakietów katalogu (data/plans.ts).
import { faqPageSchema } from "@/lib/schema";
import { BASE_PLANS, PREMIUM_PLAN } from "@/data/plans";
import { pricingFaq } from "./faq-cennika";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";

export function faqCennikaSchema() {
  return faqPageSchema(pricingFaq.map((p) => ({ question: p.q, answer: p.a })));
}

/** Oferta na pakiet: cena netto w PLN, bez daty ważności liczonej od chwili żądania. */
export function katalogOfertCennika() {
  return {
    "@context": "https://schema.org",
    "@type": "OfferCatalog",
    name: "Cennik e-kancelaria.app",
    url: `${SITE_URL}/cennik`,
    itemListElement: [...BASE_PLANS, PREMIUM_PLAN].map((plan) => ({
      "@type": "Offer",
      name: plan.name,
      description: plan.tagline,
      url: `${SITE_URL}/zgloszenie?pakiet=${plan.id}`,
      price: String(plan.price),
      priceCurrency: "PLN",
      priceSpecification: {
        "@type": "PriceSpecification",
        price: String(plan.price),
        priceCurrency: "PLN",
        valueAddedTaxIncluded: false,
      },
      availability: "https://schema.org/InStock",
    })),
  };
}
