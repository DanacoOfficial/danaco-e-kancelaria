import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Jak to działa — analiza prawna online w 3 krokach",
  description: "Trzy kroki do gotowego pisma procesowego. Wgraj dokumenty, wybierz pakiet, odbierz wynik w ~15 minut. Bez rejestracji, bez wizyty u prawnika.",
  alternates: { canonical: "https://e-kancelaria.app/jak-to-dziala" },
  openGraph: {
    title: "Jak to działa — pomoc prawna online | e-kancelaria.app",
    description: "Od problemu do gotowego pisma procesowego w 15 minut. Trzy kroki, żadnej biurokracji.",
    url: "https://e-kancelaria.app/jak-to-dziala",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "Jak działa e-kancelaria.app — 3 kroki" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Jak to działa — pomoc prawna online w 3 krokach",
    description: "Wgraj dokument, wybierz pakiet, odbierz gotowe pismo w 15 minut.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

export default function JakToDzialaLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
