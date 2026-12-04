// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ContactB2BForm from "@/components/form/ContactB2BForm";
import {
  Shield,
  Briefcase,
  Code2,
  Palette,
  BarChart3,
  Lock,
  HeadphonesIcon,
  Receipt,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import { PRZYKLAD_API } from "@/data/przyklad-api-b2b";
import { CZAS_ODPOWIEDZI_B2B, PAKIETY_B2B } from "@/data/pakiety-b2b";
import { formatKwoty } from "@/lib/produkty";

export const metadata: Metadata = {
  title: "Dla firm",
  description:
    "Analizy prawne i pisma dla firm i działów prawnych — w panelu i przez REST API, rozliczane pakietami kredytów w EUR netto.",
  alternates: { canonical: "https://e-kancelaria.app/dla-firm" },
  openGraph: {
    title: "Dla firm",
    description:
      "Panel i REST API, rozliczenie pakietami kredytów. Zmniejsz czas prawników poświęcany na rutynowe analizy.",
    url: "https://e-kancelaria.app/dla-firm",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "e-kancelaria.app dla firm" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Dla firm — analiza prawna w panelu i przez API",
    description: "Panel i REST API, pakiety kredytów B2B. Automatyczna analiza umów dla firm.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── DATA ──────────────────────────────────────────────────────────────── */

const useCases = [
  {
    Icon: Shield,
    title: "Dla działów prawnych",
    desc: "Zmniejsz czas prawników poświęcany na rutynowe analizy. Analiza umowy lub pisma wraz z identyfikacją ryzyk — zwykle w ciągu 15 minut, nie godzin.",
    points: [
      "Analiza umów, wezwań i pism procesowych",
      "Identyfikacja ryzyk prawnych w dokumencie",
      "Wyniki w PDF w panelu konta",
    ],
  },
  {
    Icon: Briefcase,
    title: "Dla kancelarii prawnych",
    desc: "Analizy i pisma procesowe zlecane w panelu konta albo z systemu kancelarii przez REST API, rozliczane kredytami z pakietu.",
    points: [
      "REST API z kluczem konta",
      "Analiza, analiza z pismem, analiza kompleksowa",
      "Saldo kredytów i historia analiz w panelu",
    ],
  },
];

const features = [
  {
    Icon: Code2,
    title: "API REST",
    desc: "Odpowiedzi JSON z kluczem API konta B2B: zlecenie analizy, jej stan i wynik oraz saldo kredytów.",
  },
  {
    Icon: Palette,
    title: "Pakiety kredytów",
    desc: "Bez abonamentu i bez limitu analiz w miesiącu. Każda analiza i każde pismo zużywa kredyty z salda konta.",
  },
  {
    Icon: BarChart3,
    title: "Panel konta B2B",
    desc: "Historia analiz, wyniki w PDF i saldo kredytów w jednym panelu.",
  },
  {
    Icon: Lock,
    title: "RODO + bezpieczeństwo",
    desc: "Połączenie szyfrowane TLS 1.3, aplikacja na serwerach w UE, umowa powierzenia przetwarzania danych (DPA) zawierana przed przekazaniem akt. Nie wykorzystujemy dokumentów klientów do budowy własnych baz wiedzy.",
  },
  {
    Icon: HeadphonesIcon,
    title: "Wsparcie",
    desc: "Pomoc przy uruchomieniu konta i integracji API przez kontakt mailowy z zespołem.",
  },
  {
    Icon: Receipt,
    title: "Rozliczenie w EUR",
    desc: `Pakiety ${PAKIETY_B2B.map((p) => p.nazwa).join(", ").replace(/, ([^,]*)$/, " i $1")}: ${PAKIETY_B2B.map((p) => formatKwoty(p.nettoGr, "eur")).join(", ").replace(/, ([^,]*)$/, " i $1")} netto, płatność jednorazowa przez Stripe.`,
  },
];

const stats = [
  { label: "rozliczenie", value: "kredyty" },
  { label: "API", value: "REST" },
  { label: "zgodność", value: "RODO" },
  { label: "serwery", value: "EU" },
];

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function DlaFirmPage() {
  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Dla firm", url: "/dla-firm" }]} />
      <Navbar />

      <main id="main-content">
        {/* ── HERO ──────────────────────────────────────────────────── */}
        <section
          style={{ background: "var(--color-bg-hero)" }}
          className="pt-[var(--navbar-h,7rem)] pb-20 px-6"
        >
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="max-w-4xl">
            {/* Gold label */}
            <div
              className="inline-block mb-6 px-4 py-1.5 rounded-full text-sm font-semibold tracking-widest uppercase"
              style={{
                color: "var(--color-brand-gold)",
                border: "1px solid rgba(174,138,56,0.35)",
                background: "rgba(174,138,56,0.08)",
              }}
            >
              Oferta B2B
            </div>

            <h1
              className="text-4xl md:text-6xl font-bold font-display leading-tight mb-6"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--color-text-light)",
              }}
            >
              e-kancelaria dla{" "}
              <span style={{ color: "var(--color-brand-gold)" }}>
                Twojej firmy
              </span>
            </h1>

            <p
              className="text-lg md:text-xl max-w-2xl mb-10 leading-relaxed"
              style={{ color: "var(--color-text-light-secondary)" }}
            >
              Udostępnij pracownikom platformę do analiz prawnych.
              Integracja API i rozliczenie pakietami kredytów.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 mb-14">
              <a
                href="#kontakt"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-semibold text-base transition-colors"
                style={{
                  background: "var(--color-brand-gold-dark)",
                  color: "var(--color-text-on-brand)",
                }}
              >
                Porozmawiaj z nami
                <ArrowRight size={18} />
              </a>
              <a
                href="#api-integracja"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-semibold text-base transition-colors"
                style={{
                  border: "1px solid rgba(174,138,56,0.4)",
                  color: "var(--color-brand-gold)",
                }}
              >
                Jak działa API
              </a>
            </div>
            <p className="-mt-8 mb-14 text-sm" style={{ color: "var(--color-text-light-secondary)" }}>
              Wolisz e-mail?{" "}
              <a href="mailto:b2b@e-kancelaria.app" className="underline">b2b@e-kancelaria.app</a>
            </p>

            {/* Stats bar */}
            <div className="flex flex-wrap gap-6 md:gap-12">
              {stats.map((s) => (
                <div key={s.label}>
                  <div
                    className="text-2xl md:text-3xl font-bold font-display"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-brand-gold)",
                    }}
                  >
                    {s.value}
                  </div>
                  <div
                    className="text-sm mt-0.5 tracking-wide uppercase"
                    style={{ color: "var(--color-text-light-muted)" }}
                  >
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
            </div>
          </div>
        </section>

        {/* ── WHY B2B ───────────────────────────────────────────────── */}
        <section
          style={{ background: "var(--color-bg-page)" }}
          className="py-20 px-6"
        >
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="text-center mb-12">
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Zastosowania
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Kto korzysta z oferty B2B?
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {useCases.map(({ Icon, title, desc, points }) => (
                <div
                  key={title}
                  className="rounded-[var(--radius-card)] p-8"
                  style={{
                    background: "var(--color-bg-surface)",
                    border: "1px solid var(--color-border-subtle)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-5"
                    style={{
                      background: "var(--color-bg-brand-subtle)",
                    }}
                  >
                    <Icon
                      size={22}
                      style={{ color: "var(--color-brand-primary)" }}
                    />
                  </div>
                  <h3
                    className="text-xl font-bold mb-3"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    {title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed mb-5"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    {desc}
                  </p>
                  <ul className="space-y-2">
                    {points.map((p) => (
                      <li
                        key={p}
                        className="flex items-start gap-2 text-sm"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        <CheckCircle2
                          size={15}
                          className="shrink-0 mt-0.5"
                          style={{ color: "var(--color-brand-primary)" }}
                        />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FEATURES GRID ─────────────────────────────────────────── */}
        <section
          style={{ background: "var(--color-bg-surface)" }}
          className="py-20 px-6"
        >
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="text-center mb-12">
              <p
                className="text-sm font-semibold tracking-widest uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Funkcjonalności
              </p>
              <h2
                className="text-3xl md:text-4xl font-bold font-display"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Co otrzymuje Twoja firma?
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {features.map(({ Icon, title, desc }) => (
                <div
                  key={title}
                  className="flex gap-5 p-6 rounded-[var(--radius-card)]"
                  style={{
                    background: "var(--color-bg-page)",
                    border: "1px solid var(--color-border-subtle)",
                  }}
                >
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      background: "var(--color-bg-brand-subtle)",
                    }}
                  >
                    <Icon
                      size={20}
                      style={{ color: "var(--color-brand-primary)" }}
                    />
                  </div>
                  <div>
                    <h3
                      className="text-base font-bold mb-1"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      {title}
                    </h3>
                    <p
                      className="text-sm leading-relaxed"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      {desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>


        {/* ── API INTEGRATION ───────────────────────────────────────── */}
        <section
          id="api-integracja"
          style={{ background: "var(--color-bg-page)" }}
          className="py-20 px-6"
        >
          <div className="mx-auto max-w-[var(--container-wide)]">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              {/* Left: text */}
              <div>
                <p
                  className="text-sm font-semibold tracking-widest uppercase mb-3"
                  style={{ color: "var(--color-brand-primary)" }}
                >
                  Integracja API
                </p>
                <h2
                  className="text-3xl md:text-4xl font-bold font-display mb-5"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  Zintegruj e-kancelaria.app ze swoim systemem
                </h2>
                <p
                  className="text-base leading-relaxed mb-6"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  REST API z odpowiedziami JSON. Analizę zlecasz jednym
                  żądaniem, a stan i wynik pobierasz po jej identyfikatorze.
                </p>
                <ul className="space-y-2 mb-8">
                  {[
                    "Ustrukturyzowane odpowiedzi JSON",
                    "Zlecenie analizy, pisma albo analizy kompleksowej",
                    "Stan i wynik analizy po identyfikatorze",
                    "Saldo kredytów konta B2B",
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2 text-sm"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      <CheckCircle2
                        size={15}
                        style={{ color: "var(--color-brand-primary)" }}
                      />
                      {item}
                    </li>
                  ))}
                </ul>
                <a
                  href="#kontakt"
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-[var(--radius-button)] font-semibold text-sm transition-colors"
                  style={{
                    background: "var(--color-brand-primary)",
                    color: "var(--color-text-on-brand)",
                  }}
                >
                  Poproś o klucz API
                  <ArrowRight size={16} />
                </a>
              </div>

              {/* Right: code block */}
              <div
                className="rounded-[var(--radius-card)] overflow-hidden"
                style={{
                  background: "var(--color-bg-hero)",
                  border: "1px solid rgba(243,241,235,0.08)",
                  boxShadow: "var(--shadow-lg)",
                }}
              >
                {/* Code block header */}
                <div
                  className="flex items-center gap-2 px-5 py-3"
                  style={{ borderBottom: "1px solid rgba(243,241,235,0.08)" }}
                >
                  <span className="w-3 h-3 rounded-full bg-red-500/70" />
                  <span className="w-3 h-3 rounded-full bg-yellow-500/70" />
                  <span className="w-3 h-3 rounded-full bg-green-500/70" />
                  <span
                    className="ml-3 text-xs font-mono"
                    style={{ color: "var(--color-text-light-muted)" }}
                  >
                    POST /v1/analizy — żądanie i odpowiedź
                  </span>
                </div>
                {/* Code */}
                <pre
                  tabIndex={0}
                  aria-label="Przykładowe żądanie i odpowiedź API"
                  className="p-6 text-sm font-mono leading-relaxed overflow-x-auto"
                  style={{ color: "rgba(243,241,235,0.85)" }}
                >
                  <code>{PRZYKLAD_API}</code>
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* ── FORMULARZ KONTAKTOWY B2B ─────────────────────────────── */}
        <section style={{ background: "var(--color-bg-page)" }} className="py-20 px-6">
          <div className="mx-auto max-w-3xl">
            <div className="text-center mb-10">
              <div className="flex items-center justify-center gap-3 mb-4">
                <div className="w-8 h-px" style={{ background: "var(--color-brand-gold)" }} />
                <span
                  className="text-sm font-semibold uppercase tracking-[0.12em]"
                  style={{ color: "var(--color-brand-gold-ink)" }}
                >
                  Kontakt
                </span>
                <div className="w-8 h-px" style={{ background: "var(--color-brand-gold)" }} />
              </div>
              <h2
                className="text-3xl md:text-4xl font-bold font-display mb-3"
                style={{ fontFamily: "var(--font-display)", color: "var(--color-text-primary)" }}
              >
                Porozmawiajmy o wdrożeniu
              </h2>
              <p className="text-base" style={{ color: "var(--color-text-secondary)" }}>
                Wypełnij formularz, a wrócimy z ofertą {CZAS_ODPOWIEDZI_B2B}.
              </p>
            </div>
            <ContactB2BForm type="firma" />
          </div>
        </section>

        {/* ── FINAL CTA ─────────────────────────────────────────────── */}
        <section
          style={{ background: "var(--color-bg-hero)" }}
          className="py-20 px-6 text-center"
        >
          <div className="mx-auto max-w-2xl">
            <h2
              className="text-3xl md:text-4xl font-bold font-display mb-5"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--color-text-light)",
              }}
            >
              Zacznij integrację już dziś
            </h2>
            <p
              className="text-lg mb-8"
              style={{ color: "var(--color-text-light-secondary)" }}
            >
              Napisz do nas, a wrócimy z ofertą {CZAS_ODPOWIEDZI_B2B}.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="#kontakt"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-semibold text-base transition-colors"
                style={{
                  background: "var(--color-brand-gold-dark)",
                  color: "var(--color-text-on-brand)",
                }}
              >
                Wyślij zapytanie B2B
                <ArrowRight size={18} />
              </a>
              <Link
                href="/dla-kancelarii#plany"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-[var(--radius-button)] font-semibold text-base transition-colors"
                style={{
                  border: "1px solid rgba(243,241,235,0.15)",
                  color: "var(--color-text-light-secondary)",
                }}
              >
                Zobacz pakiety kredytów
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
