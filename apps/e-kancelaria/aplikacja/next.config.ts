// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { NextConfig } from "next";
import { adresStrefy } from "./src/lib/strefa-klienta";

const nextConfig: NextConfig = {
  // Wydanie standalone: server.js + .next obok siebie (releases/<wydanie>).
  output: "standalone",
  // Bez naglowka X-Powered-By: Next.js — zbedna informacja o stosie.
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/api/pismo": ["./assets/fonts/*.ttf"],
    "/api/raport": ["./assets/fonts/*.ttf"],
    "/orzeczenia/\\[id\\]/pdf": ["./assets/fonts/*.ttf"],
    "/api/konto/zapisz-lex": ["./assets/fonts/*.ttf"],
  },
  // Tree-shake duże paczki — mniejszy bundle
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
    // Prerender strefy przepisów woła proxy bazy LEX (semafor 4, współdzielony z produkcją):
    // mniej stron naraz i ponowienie zamiast przerwanej budowy przy chwilowym 503 proxy.
    staticGenerationMaxConcurrency: 2,
    staticGenerationRetryCount: 2,
    // Wydanie tylko do odczytu: odświeżone strony ISR zostają w pamięci.
    isrFlushToDisk: false,
  },
  compiler: {
    // W produkcji znikaja console.log/info/debug; console.error i console.warn
    // zostaja — bez nich awarii platnosci nie da sie zdiagnozowac z dziennika.
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false,
  },
  // www → non-www kodem 301: Google odrzucał 308 przy weryfikacji GSC (audyt 10.06.2026).
  async redirects() {
    return [
      // Mapa witryny jest pod /sitemap-index.xml (indeks segmentów); stary adres /sitemap.xml przekierowuje na nią.
      { source: "/sitemap.xml", destination: "/sitemap-index.xml", statusCode: 301 },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.e-kancelaria.app" }],
        destination: "https://e-kancelaria.app/:path*",
        statusCode: 301,
      },
      // Typowe adresy logowania/rejestracji wpisywane z pamięci (404 w dzienniku Caddy). Cel bezwzględny na
      // login.e-kancelaria.app: jeden krok zamiast 301 na /zaloguj i 308 middleware na subdomenę.
      { source: "/:p(login|logowanie|signin|sign-in)", destination: adresStrefy("/zaloguj"), statusCode: 301 },
      { source: "/:p(register|signup|sign-up|rejestruj)", destination: adresStrefy("/rejestracja"), statusCode: 301 },
      // Adres precedensu nie odpowiadał treści (uchwała dotyczy prowizji przy wcześniejszej spłacie kredytu).
      {
        source: "/precedensy/iii-czp-45-19-sn-bte-cesja-przedawnienie",
        destination: "/precedensy/iii-czp-45-19-prowizja-wczesniejsza-splata-kredytu",
        statusCode: 301,
      },
    ];
  },
  // /og-image.png → statyczny obraz OG z pakietu identyfikacji.
  async rewrites() {
    return [
      { source: "/og-image.png", destination: "/opengraph-image.png" },
    ];
  },
  // Nagłówki bezpieczeństwa
  async headers() {
    return [
      // Zasoby techniczne poza indeksem (zaśmiecały raport GSC); Google nadal je pobiera.
      {
        source: "/_next/static/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      // Pliki mediów z wersją w nazwie: cache na rok. Logo i ikony bez wersji w nazwie: doba.
      {
        source: "/media/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/logo-poziomy.svg",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400" },
        ],
      },
      {
        source: "/icon-:rozmiar.png",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400" },
        ],
      },
      {
        source: "/tla/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      // Favicon i pliki ikon — to nie są strony, nie indeksować
      {
        source: "/favicon.ico",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // COOP: oddziela okno witryny od dokumentow z innych domen (np.
          // wyskakujacych). "allow-popups" zeby przekierowanie do kasy Stripe
          // nie stracilo kontekstu. Zgloszone przez kontrole bezpieczenstwa Google.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              // googleadservices i doubleclick sa wymagane przez tag konwersji
              // Google Ads: gtag.js dociaga z nich drugi skrypt i wysyla zgloszenia.
              // Bez nich tag laduje sie, ale konwersje nie docieraja.
              // static.cloudflareinsights.com: beacon Cloudflare Web Analytics wstrzykiwany przez Cloudflare (błąd CSP w konsoli, SEO-26-11).
              "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://js.stripe.com https://static.cloudflareinsights.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: https:",
              // ad.doubleclick.net: pomiar konwersji Ads (ccm/s/collect) po zgodzie — blokada CSP w konsoli 07.10.2026.
              "connect-src 'self' https://api.e-kancelaria.app https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://ad.doubleclick.net https://stats.g.doubleclick.net https://www.google.com https://www.google.pl https://pagead2.googlesyndication.com https://api.stripe.com https://cloudflareinsights.com",
              "frame-src https://js.stripe.com https://hooks.stripe.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              // Ekran /potwierdz-email wysyła odsyłacz formularzem POST do Workera (SEC-03); Worker przekierowuje
              // na subdomenę strefy klienta albo na apex, a przeglądarka sprawdza form-action także dla przekierowań.
              "form-action 'self' https://api.e-kancelaria.app https://e-kancelaria.app https://login.e-kancelaria.app",
              // Plugin przeglądarki (object, embed, applet) nie są potrzebne nigdzie w witrynie (BEZ-10).
              "object-src 'none'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
