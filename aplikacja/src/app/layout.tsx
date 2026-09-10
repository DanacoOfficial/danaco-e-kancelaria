import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Cormorant_Garamond, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import dynamic from "next/dynamic";
import "./globals.css";
import ClientProviders from "@/components/layout/ClientProviders";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import TagGoogle from "@/components/layout/TagGoogle";

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
const CF_ANALYTICS_TOKEN = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST;

// Lazy-load — nie blokują initial render, ładują się po hydration
const CookieConsent = dynamic(() => import("@/components/ui/CookieConsent"));
const ChatWidget    = dynamic(() => import("@/components/ui/ChatWidget"));
const LaunchBanner  = dynamic(() => import("@/components/ui/LaunchBanner"));
const AnalyticsGate = dynamic(() => import("@/components/layout/AnalyticsGate"));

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
});

// Kroj maszynowy z ksiegi marki. Bez tego --font-mono schodzil na domyslny
// kroj przegladarki - numery artykulow i krokow renderowaly sie Courierem.
const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#2D6B48" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1512" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://e-kancelaria.app"),
  title: {
    default: "Analiza prawna online w 15 minut — od 149 zł | e-kancelaria.app",
    template: "%s | e-kancelaria.app",
  },
  description: "Analiza prawna online w 15 minut, bez wizyty u prawnika. Sprzeciw od nakazu zapłaty, sprawa spadkowa, rozwód, windykacja. Od 149 zł, pomoc 24/7.",
  keywords: ["sprzeciw od nakazu zapłaty", "analiza prawna online", "pomoc prawna online", "analiza umowy", "pismo procesowe", "analiza dokumentu prawnego", "windykacja pomoc prawna"],
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  // Bez canonical na poziomie layoutu: dziedziczyly go strony 404 i trasy bez wlasnego
  // canonical, wskazujac strone glowna (P-23). Kazda strona indeksowana ma wlasny.
  openGraph: {
    title: "Analiza prawna online w 15 minut — od 149 zł | e-kancelaria.app",
    description: "Analiza prawna online bez wizyty u prawnika. Sprzeciw od nakazu zapłaty, sprawa spadkowa, rozwód, windykacja. Od 149 zł, pomoc 24/7.",
    url: "https://e-kancelaria.app",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    // Images przychodzą automatycznie z `src/app/opengraph-image.tsx` (Next.js konwencja).
  },
  twitter: {
    card: "summary_large_image",
    title: "Analiza prawna online w 15 minut — od 149 zł",
    description: "Sprzeciw od nakazu zapłaty, sprawa spadkowa, rozwód, windykacja. Pomoc 24/7.",
    // Twitter image równiez z konwencji `src/app/twitter-image.tsx` / fallback do opengraph-image.
  },
  ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION && {
    verification: {
      google: process.env.NEXT_PUBLIC_GSC_VERIFICATION,
    },
  }),
};

const legalServiceSchema = {
  "@context": "https://schema.org",
  "@type": "LegalService",
  name: "e-kancelaria.app",
  description: "Platforma pomocy prawnej online — analiza dokumentów, strategia działania i gotowe pisma procesowe",
  url: "https://e-kancelaria.app",
  provider: { "@type": "Organization", name: "e-kancelaria.app", url: "https://e-kancelaria.app" },
  priceRange: "149–1000 PLN",
  areaServed: { "@type": "Country", name: "PL" },
  availableLanguage: "pl",
  openingHours: "Mo-Su 00:00-24:00",
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://e-kancelaria.app/#organizacja",
  name: "e-kancelaria.app",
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
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://e-kancelaria.app/#witryna",
  name: "e-kancelaria.app",
  url: "https://e-kancelaria.app",
  publisher: { "@id": "https://e-kancelaria.app/#organizacja" },
  potentialAction: {
    "@type": "SearchAction",
    target: { "@type": "EntryPoint", urlTemplate: "https://e-kancelaria.app/zgloszenie?q={search_term_string}" },
    "query-input": "required name=search_term_string",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl" className={`${jakartaSans.variable} ${cormorantGaramond.variable} ${jetBrainsMono.variable}`} data-scroll-behavior="smooth">
      <head>
        {/* Wczesne polaczenie z API — pierwsze zapytanie klienta (stan sesji,
            czat, wyszukiwarka) idzie na ta subdomene. Audyt wskazuje ~300 ms
            oszczednosci LCP. Font stat pod fonts.gstatic dokladamy tak samo. */}
        <link rel="preconnect" href="https://api.e-kancelaria.app" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(legalServiceSchema) }}
        />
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
        {GOOGLE_ADS_ID && <TagGoogle id={GOOGLE_ADS_ID} />}
        {(GA_ID || POSTHOG_KEY) && (
          <AnalyticsGate
            gaId={GA_ID}
            posthogKey={POSTHOG_KEY}
            posthogHost={POSTHOG_HOST}
          />
        )}
        {CF_ANALYTICS_TOKEN && (
          <Script
            id="cf-web-analytics"
            strategy="afterInteractive"
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={`{"token": "${CF_ANALYTICS_TOKEN}"}`}
          />
        )}
        <ClientProviders>
          {children}
          <ErrorBoundary><LaunchBanner /></ErrorBoundary>
          <ErrorBoundary><CookieConsent /></ErrorBoundary>
          <ErrorBoundary><ChatWidget /></ErrorBoundary>
        </ClientProviders>
      </body>
    </html>
  );
}
