import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Uklad wdrozeniowy na danaco-web: server.js + .next obok siebie,
  // usluga startuje przez . Rozwinieta konfiguracja
  // zapisana w produkcyjnym server.js z 29.07 potwierdza to ustawienie.
  output: "standalone",
  // Bez naglowka X-Powered-By: Next.js — zbedna informacja o stosie.
  poweredByHeader: false,
  // Tree-shake duże paczki — mniejszy bundle
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
    // Prerender strefy przepisów woła most bazy LEX (semafor 4, współdzielony z produkcją):
    // mniej stron naraz i ponowienie zamiast przerwanej budowy przy chwilowym 503 mostu.
    staticGenerationMaxConcurrency: 2,
    staticGenerationRetryCount: 2,
  },
  compiler: {
    // W produkcji znikaja console.log/info/debug; console.error i console.warn
    // zostaja — bez nich awarii platnosci nie da sie zdiagnozowac z dziennika.
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false,
  },
  // Redirect www → non-www (canonical domain)
  //
  // Audyt GSC 2026-06-10: redirect zwracał 308 (Next.js domyślne dla `permanent: true`),
  // co spowodowało "Niepowodzenie weryfikacji" w raporcie "Strona zawiera przekierowanie".
  // Google preferuje 301 dla redirectów kanonicznych — używamy explicit `statusCode: 301`
  // zamiast `permanent: true` (Next.js docs potwierdzają: `statusCode` wins over `permanent`).
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.e-kancelaria.app" }],
        destination: "https://e-kancelaria.app/:path*",
        statusCode: 301,
      },
    ];
  },
  // Rewrite: /og-image.png → generowany dynamicznie przez opengraph-image.tsx
  async rewrites() {
    return [
      // Trasa generatora zastapiona plikiem statycznym z pakietu identyfikacji.
      { source: "/og-image.png", destination: "/opengraph-image.png" },
    ];
  },
  // Nagłówki bezpieczeństwa
  async headers() {
    return [
      // Static assets Next.js — NIGDY nie powinny być indeksowane przez Google.
      // GSC pokazuje je w "Strona zeskanowana, ale jeszcze nie zindeksowana"
      // co zaśmieca raport. X-Robots-Tag noindex,nofollow mówi Google explicit:
      // "to są zasoby techniczne, nie strony — nie próbuj ich indeksować".
      // Google nadal je pobiera (potrzebne do renderowania JS), ale nie zalicza
      // do listy stron do zaindeksowania.
      {
        source: "/_next/static/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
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
              "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://js.stripe.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: https:",
              "connect-src 'self' https://api.e-kancelaria.app https://www.google-analytics.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.google.com https://pagead2.googlesyndication.com https://api.stripe.com",
              "frame-src https://js.stripe.com https://hooks.stripe.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
