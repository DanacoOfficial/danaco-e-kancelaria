// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Cormorant_Garamond, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import dynamic from "next/dynamic";
import "./globals.css";
import ClientProviders from "@/components/layout/ClientProviders";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import OdroczoneWidzety from "@/components/layout/OdroczoneWidzety";
import TagGoogle from "@/components/layout/TagGoogle";
import { SKRYPT_ZNACZNIKA_ZGODY } from "@/lib/zgoda-cookies";
import { ID_GOOGLE_ADS } from "@/lib/google-ads";
import { danePowiazanMarki } from "@/lib/marka";
import { KOLOR_MOTYWU } from "@/lib/schema";
import { NAJTANSZY_PAKIET } from "@/data/plans";
import { KROTKO_CZAS_ANALIZY, POCZATEK_LICZENIA } from "@/data/czas-realizacji";

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const CF_ANALYTICS_TOKEN = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST;

// Lazy-load — nie blokują initial render, ładują się po hydration
const CookieConsent = dynamic(() => import("@/components/ui/CookieConsent"));
const AnalyticsGate = dynamic(() => import("@/components/layout/AnalyticsGate"));
const PomiarCzasu = dynamic(() => import("@/components/layout/PomiarCzasu"));

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-ui",
  display: "swap",
});

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
  // Bez wstępnego ładowania całej rodziny: 6 plików fontów w <head> opóźniało LCP (lab 4,2 s, P-20).
  // Wstępnie ładuje się tylko waga h1 (700, podzbiór latin) przez osobną instancję poniżej.
  preload: false,
});

// Ta sama waga 700 co w h1 (font-bold font-display): osobna instancja wyłącznie po to, by w <head>
// był preload jednego pliku latin. Plik ma ten sam adres co 700 z rodziny powyżej, więc przeglądarka go współdzieli.
const cormorantNaglowekH1 = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-display-h1",
  display: "swap",
  preload: true,
});

// Kroj maszynowy z ksiegi marki. Bez tego --font-mono schodzil na domyslny
// kroj przegladarki - numery artykulow i krokow renderowaly sie Courierem.
const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-mono",
  display: "swap",
  preload: false,
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: KOLOR_MOTYWU },
    { media: "(prefers-color-scheme: dark)", color: "#0B1512" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://e-kancelaria.app"),
  title: {
    default: `Analiza prawna online ${KROTKO_CZAS_ANALIZY} — od ${NAJTANSZY_PAKIET.price} zł netto | e-kancelaria.app`,
    template: "%s | e-kancelaria.app",
  },
  description: `Analiza prawna online ${KROTKO_CZAS_ANALIZY} ${POCZATEK_LICZENIA}, bez wizyty u prawnika. Sprzeciw od nakazu zapłaty, sprawa spadkowa, rozwód, windykacja. Od ${NAJTANSZY_PAKIET.price} zł netto, pomoc 24/7.`,
  keywords: ["kancelaria pomocy prawnej online", "sprzeciw od nakazu zapłaty", "analiza prawna online", "pomoc prawna online", "analiza umowy", "pismo procesowe", "analiza dokumentu prawnego", "windykacja pomoc prawna"],
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  // Bez canonical na poziomie layoutu: dziedziczyly go strony 404 i trasy bez wlasnego
  // canonical, wskazujac strone glowna (P-23). Kazda strona indeksowana ma wlasny.
  // Bez tytułu, opisu i adresu OG: podstrony dziedziczyły je ze strony głównej
  // (07.10.2026). Obraz OG pochodzi z src/app/opengraph-image.png.
  openGraph: {
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
  ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION && {
    verification: {
      google: process.env.NEXT_PUBLIC_GSC_VERIFICATION,
    },
  }),
};

// LegalService opisuje usługę, nie każdą podstronę — jest wyłącznie na stronie głównej (P-15).
const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://e-kancelaria.app/#organizacja",
  name: "e-kancelaria.app",
  // Samo „e-kancelaria” nosiły inne podmioty (m.in. e-Kancelaria GPF S.A. w upadłości): nazwa zawsze z domeną i spółką.
  // „Kancelaria pomocy prawnej online” — podnazwa platformy i nazwa marki (decyzja właściciela 12.10.2026, R49).
  alternateName: ["e-kancelaria.app — Kancelaria pomocy prawnej online", "Kancelaria pomocy prawnej online", "e-kancelaria.app — platforma Danaco Holding Group"],
  slogan: "Kancelaria pomocy prawnej online",
  description: "e-kancelaria.app — kancelaria pomocy prawnej online: analiza sprawy, strategia i gotowe pisma procesowe.",
  legalName: "Danaco Holding Group sp. z o.o.",
  url: "https://e-kancelaria.app",
  logo: {
    "@type": "ImageObject",
    url: "https://e-kancelaria.app/logo-512.png",
    width: 512,
    height: 512,
  },
  // Dane rejestrowe za regulaminem i polityka prywatnosci serwisu.
  taxID: "5482734802",
  vatID: "PL5482734802",
  identifier: [
    { "@type": "PropertyValue", propertyID: "KRS", value: "0000882447" },
    { "@type": "PropertyValue", propertyID: "REGON", value: "388115432" },
  ],
  contactPoint: { "@type": "ContactPoint", email: "support@e-kancelaria.app", contactType: "customer service", availableLanguage: "Polish" },
  address: { "@type": "PostalAddress", streetAddress: "ul. gen. J. Hallera 81", addressLocality: "Cieszyn", postalCode: "43-400", addressCountry: "PL" },
  areaServed: [
    { "@type": "Country", name: "PL" },
    { "@type": "City", name: "Warszawa" },
    { "@type": "City", name: "Kraków" },
    { "@type": "City", name: "Wrocław" },
    { "@type": "City", name: "Poznań" },
    { "@type": "City", name: "Gdańsk" },
  ],
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    opens: "00:00",
    closes: "23:59",
  },
  ...danePowiazanMarki(),
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://e-kancelaria.app/#witryna",
  name: "e-kancelaria.app",
  url: "https://e-kancelaria.app/",
  inLanguage: "pl-PL",
  publisher: { "@id": "https://e-kancelaria.app/#organizacja" },
  // Bez SearchAction: wskazywał formularz zamówienia, nie wyszukiwarkę, a Google wycofał
  // pole wyszukiwania w wynikach (11.2024).
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl" className={`${jakartaSans.variable} ${cormorantGaramond.variable} ${cormorantNaglowekH1.variable} ${jetBrainsMono.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Znacznik zgody przed pierwszym malowaniem: baner zgody, pasek CTA i dymek czatu (globals.css). */}
        <script dangerouslySetInnerHTML={{ __html: SKRYPT_ZNACZNIKA_ZGODY }} />
        {/* Wczesne polaczenie z API — pierwsze zapytanie klienta (stan sesji,
            czat, wyszukiwarka) idzie na ta subdomene. Audyt wskazuje ~300 ms
            oszczednosci LCP. Fonty sa self-hostowane (next/font), wiec bez preconnect do gstatic. */}
        <link rel="preconnect" href="https://api.e-kancelaria.app" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
      </head>
      <body className="min-h-screen flex flex-col">
        <a href="#main-content" className="skip-to-content">
          Przejdź do treści
        </a>
        <TagGoogle id={ID_GOOGLE_ADS} ga4={GA_ID} />
        {POSTHOG_KEY && <AnalyticsGate posthogKey={POSTHOG_KEY} posthogHost={POSTHOG_HOST} />}
        <PomiarCzasu />
        {CF_ANALYTICS_TOKEN && (
          <Script
            id="cf-web-analytics"
            strategy="lazyOnload"
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={`{"token": "${CF_ANALYTICS_TOKEN}"}`}
          />
        )}
        <ClientProviders>
          {children}
          <ErrorBoundary><CookieConsent /></ErrorBoundary>
          <ErrorBoundary><OdroczoneWidzety /></ErrorBoundary>
        </ClientProviders>
      </body>
    </html>
  );
}
