// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * JSON-LD schema helpers for structured data.
 *
 * Generates schema.org objects that can be serialized and injected into
 * <script type="application/ld+json"> tags. Used by:
 * - Root layout (LegalService, Organization, WebSite, FAQPage — already there)
 * - /porady/[slug] guides (Article + BreadcrumbList)
 * - /[topic]/[miasto] city pages (LocalBusiness + FAQPage + BreadcrumbList)
 * - /miasta/[miasto] city hubs (LocalBusiness + BreadcrumbList)
 */

import { PLANY_CENY } from "@/data/plans";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";

/** Identyfikator węzła Organization z layoutu (src/app/layout.tsx). */
export const ORGANIZACJA_ID = "https://e-kancelaria.app/#organizacja";

/** Kolor motywu przeglądarki: viewport.themeColor (layout.tsx) i theme_color manifestu. */
export const KOLOR_MOTYWU = "#2D6B48";

/** Data, do której obowiązuje obecny cennik (priceValidUntil w ofertach). */
export const CENNIK_WAZNY_DO = "2027-12-31";

// ---------- Breadcrumb ----------

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function breadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : `${SITE_URL}${item.url}`,
    })),
  };
}

// ---------- Article (for /porady/*) ----------

export interface ArticleSchemaInput {
  headline: string;
  description: string;
  url: string;
  image?: string;
  datePublished?: string; // ISO 8601; pominięta, gdy źródło nie ma stałej daty publikacji
  dateModified: string;  // ISO 8601
  authorName?: string;
}

export function articleSchema(input: ArticleSchemaInput) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.headline,
    description: input.description,
    image: input.image ?? `${SITE_URL}/og-image.png`,
    ...(input.datePublished ? { datePublished: input.datePublished } : {}),
    dateModified: input.dateModified,
    author: {
      "@type": "Organization",
      name: input.authorName ?? "Zespół e-kancelaria.app",
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: "e-kancelaria.app",
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo-512.png`,
        width: 512,
        height: 512,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": input.url.startsWith("http") ? input.url : `${SITE_URL}${input.url}`,
    },
  };
}

// ---------- FAQPage (per-page, in addition to root FAQ) ----------
//
// UWAGA (2026-05): Google wycofuje rich results FAQ od 7 maja 2026.
// Komunikat w GSC: "Raport o stanie wyników FAQ zostanie usunięty w czerwcu 2026".
// Schema FAQPage NADAL jest poprawna — Google ją indeksuje i może zaliczyć
// na poczet contentu — ale nie pokazuje już rich snippets w SERP.
// Trzymamy helper na wypadek przyszlej zmiany; strony [topic]/[miasto] uzywaja
// articleSchema (tresc) — HowTo zdjete 04.09.2026, Google nie pokazuje go od 2023 r.

export interface FAQItem {
  question: string;
  answer: string;
}

export function faqPageSchema(items: FAQItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };
}

// ---------- LocalBusiness (per city) ----------

export interface LocalBusinessInput {
  /** Miejscownik z przyimkiem, np. "w Katowicach". Bez niego nazwa wychodzi w mianowniku. */
  cityLocative?: string;
  cityName: string;
  cityUrl: string; // e.g. /miasta/warszawa OR /rozwod/warszawa
  /** Single label (used in `name`) — e.g. "Pomoc prawna" */
  serviceType: string;
  /** Optional array of specific local services for richer schema (Google likes this). */
  serviceTypes?: string[];
  description: string;
  courtName?: string;
  courtAddress?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
}

export function localBusinessSchema(input: LocalBusinessInput) {
  const url = input.cityUrl.startsWith("http")
    ? input.cityUrl
    : `${SITE_URL}${input.cityUrl}`;

  return {
    "@context": "https://schema.org",
    // LocalBusiness deklaruje placowke. Platforma jej nie ma w kazdym miescie,
    // a podanie adresu z Cieszyna przy 120 stronach byloby gorszym sygnalem
    // niz brak deklaracji. Service z areaServed opisuje stan faktyczny.
    "@type": "Service",
    name: `e-kancelaria.app — ${input.serviceType} ${input.cityLocative ?? input.cityName}`,
    description: input.description,
    // Nazwy alternatywne z miastem (R47: frazy w metadanych); bez „adwokat/radca/kancelaria adwokacka” — usługa nią nie jest.
    alternateName: [`Pomoc prawna ${input.cityName}`, `Pomoc prawna online ${input.cityName}`, `Analiza prawna online ${input.cityName}`],
    url,
    image: `${SITE_URL}/og-image.png`,
    priceRange: "149–1000 PLN netto",
    areaServed: {
      "@type": "City",
      name: input.cityName,
      ...(input.latitude && input.longitude
        ? {
            geo: {
              "@type": "GeoCoordinates",
              latitude: input.latitude,
              longitude: input.longitude,
            },
          }
        : {}),
    },
    serviceType: input.serviceTypes && input.serviceTypes.length > 0 ? input.serviceTypes : input.serviceType,
    provider: {
      "@type": "Organization",
      name: "e-kancelaria.app",
      url: SITE_URL,
    },
    availableLanguage: "pl",
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday", "Tuesday", "Wednesday", "Thursday",
        "Friday", "Saturday", "Sunday",
      ],
      opens: "00:00",
      closes: "23:59",
    },
  };
}

// ---------- Service + Offer (per topic × city) ----------
// Jedyny węzeł Service na stronie miasta × temat (łączy dawny LocalBusiness i ofertę).
// Powiadamia Google o konkretnej cenie usługi w konkretnym mieście.
// Google może wyświetlić to w rich snippet (cena obok wyniku w SERP).

export interface ServiceOfferInput {
  serviceName: string;         // e.g. "Sprawa spadkowa — gotowe pismo procesowe"
  description: string;
  url: string;                 // strona docelowa, np. /spadki/szczecin
  cityName: string;
  price: number;               // cena platformy w PLN, np. 249
  filingFeePln?: number;       // opcjonalnie: opłata sądowa do dodania w description
  latitude?: number;
  longitude?: number;
}

export function serviceOfferSchema(input: ServiceOfferInput) {
  const url = input.url.startsWith("http") ? input.url : `${SITE_URL}${input.url}`;

  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#usluga`,
    name: input.serviceName,
    description: input.description,
    // Nazwy alternatywne z miastem (R47: frazy w metadanych); bez „adwokat/radca/kancelaria adwokacka” — usługa nią nie jest.
    alternateName: [`Pomoc prawna ${input.cityName}`, `Pomoc prawna online ${input.cityName}`, `Analiza prawna online ${input.cityName}`],
    serviceType: input.serviceName,
    url,
    image: `${SITE_URL}/og-image.png`,
    provider: { "@id": ORGANIZACJA_ID },
    availableLanguage: "pl",
    areaServed: {
      "@type": "City",
      name: input.cityName,
      ...(input.latitude && input.longitude
        ? {
            geo: {
              "@type": "GeoCoordinates",
              latitude: input.latitude,
              longitude: input.longitude,
            },
          }
        : {}),
    },
    offers: {
      // Strona mowi "od 399 zl", wiec cena sztywna byla deklaracja niezgodna
      // z trescia widoczna dla czytelnika. AggregateOffer oddaje widelki.
      "@type": "AggregateOffer",
      lowPrice: String(input.price),
      highPrice: String(PLANY_CENY[PLANY_CENY.length - 1]),
      offerCount: String(PLANY_CENY.length),
      priceCurrency: "PLN",
      // Ceny katalogu są cenami netto: VAT 23% doliczany jest w koszyku (decyzja właściciela z 10.10.2026).
      priceSpecification: {
        "@type": "PriceSpecification",
        priceCurrency: "PLN",
        valueAddedTaxIncluded: false,
      },
      availability: "https://schema.org/InStock",
      url,
      // Stała data z danych cennika: nie zmienia się przy każdym wydaniu.
      priceValidUntil: CENNIK_WAZNY_DO,
    },
  };
}

// ---------- Helper: render <script> JSON-LD payload as string ----------

export function jsonLdString(schema: object): string {
  // „<” jako \u003c: tekst z bazy (np. tytuł przepisu) nie zamknie znacznika <script>.
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}
