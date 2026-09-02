import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CaseTypesGrid from "@/components/landing/CaseTypesGrid";
import {
  FileText,
  CreditCard,
  Download,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: "Jakie sprawy obsługujemy",
  description:
    "Analiza prawna online dla 12 kategorii spraw: prawo cywilne, karne, rodzinne, pracy, budowlane i więcej. Wynik w ~15 minut, od 99 zł, bez rejestracji.",
  alternates: {
    canonical: "https://e-kancelaria.app/jakie-sprawy",
  },
  openGraph: {
    title: "Jakie sprawy obsługujemy | e-kancelaria.app",
    description:
      "12 kategorii spraw prawnych — jedna platforma. Analiza prawna online rodzaje spraw: cywilne, karne, rodzinne, pracy i wiele innych. Od 99 zł.",
    url: "https://e-kancelaria.app/jakie-sprawy",
    siteName: "e-kancelaria.app",
    type: "website",
    locale: "pl_PL",
  },
  twitter: {
    card: "summary_large_image",
    title: "Jakie sprawy obsługujemy | e-kancelaria.app",
    description: "12 kategorii spraw prawnych. Analiza online od 99 zł, wynik w ~15 minut.",
    images: ["https://e-kancelaria.app/og-image.png"],
  },
};

/* ─── DATA ──────────────────────────────────────────────────────────────── */

const steps = [
  {
    icon: FileText,
    num: "01",
    title: "Opisz sprawę",
    desc: "Wypełniasz formularz krok po kroku. Wybierasz kategorię, opisujesz sytuację swoimi słowami i wgrywasz dokumenty. Bez rejestracji.",
    time: "~2 min",
  },
  {
    icon: CreditCard,
    num: "02",
    title: "Zapłać",
    desc: "Wybierasz pakiet dopasowany do złożoności sprawy. Płatność online — BLIK, karta, Revolut Pay. Bezpiecznie i od razu.",
    time: "~1 min",
  },
  {
    icon: Download,
    num: "03",
    title: "Otrzymaj wynik",
    desc: "Twoja sprawa trafia do analizy prawnej. Otrzymujesz szczegółowy dokument PDF: ocena szans, rekomendacje, gotowe pisma.",
    time: "~15 min",
  },
];

const packages = [
  {
    id: "demo",
    name: "Demo",
    price: "0 zł",
    badge: "Start",
    badgeBg: "bg-[var(--color-bg-surface-2)] text-[var(--color-text-muted)]",
    tagline: "Poznaj jak działa platforma",
    cases: [
      "Pierwsze zapytanie bez opłaty",
      "Krótka ocena sytuacji",
      "Weryfikacja czy Twoja sprawa podlega obsłudze",
    ],
    highlight: false,
    premium: false,
  },
  {
    id: "basic",
    name: "Analiza",
    price: "99 zł",
    badge: "Podstawowy",
    badgeBg: "bg-[var(--color-bg-surface-2)] text-[var(--color-text-primary)]",
    tagline: "Wiesz, na czym stoisz",
    cases: [
      "Analiza umowy",
      "Weryfikacja dokumentów",
      "Reklamacja konsumencka",
      "Pierwsza ocena sprawy",
    ],
    highlight: false,
    premium: false,
  },
  {
    id: "standard",
    name: "Analiza + Strategia",
    price: "179 zł",
    badge: "Najpopularniejszy",
    badgeBg: "bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)]",
    tagline: "Wiesz, co robić i dlaczego",
    cases: [
      "Sprawy pracownicze",
      "Windykacja należności",
      "Alimenty i majątek",
      "Prawo konsumenckie",
      "Prawo rodzinne",
    ],
    highlight: false,
    premium: false,
  },
  {
    id: "pro",
    name: "Analiza + Pismo",
    price: "249 zł",
    badge: "Do sądu",
    badgeBg: "bg-[var(--color-brand-gold)]/15 text-amber-700",
    tagline: "Gotowe do złożenia w sądzie",
    cases: [
      "Nakaz zapłaty (sprzeciw)",
      "Sprawy karne",
      "Prawo skarbowe",
      "Spory sądowe",
      "Ochrona dóbr osobistych",
    ],
    highlight: true,
    premium: false,
  },
  {
    id: "enterprise",
    name: "Analiza + Orzecznictwo",
    price: "349 zł",
    badge: "Głębia",
    badgeBg: "bg-[var(--color-brand-primary)]/15 text-[var(--color-brand-primary)]",
    tagline: "Głębia na poziomie kancelarii",
    cases: [
      "Apelacje i kasacje",
      "Sprawy o zachowek",
      "Spory z instytucjami",
      "Sprawy gospodarcze",
      "Precedensowe linie orzecznicze",
    ],
    highlight: false,
    premium: false,
  },
  {
    id: "pakiet-sprawy",
    name: "Pakiet Sprawy",
    price: "449 zł",
    badge: "Kompletny",
    badgeBg: "bg-[var(--color-brand-gold)]/20 text-[var(--color-brand-gold-dark)]",
    tagline: "Analiza · Strategia · Pismo · Mapa",
    cases: [
      "Skomplikowane sprawy korporacyjne",
      "Prawo spółek i KRS",
      "Pełna strategia procesowa",
      "Wiele pism + analiza ryzyka",
      "Mapa sprawy (21 sekcji)",
    ],
    highlight: false,
    premium: false,
  },
];

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function JakieSpragyPage() {
  return (
    <>
      <Navbar />
      <main>
        {/* ─── SECTION 1: HERO ──────────────────────────────────────────── */}
        <section className="bg-[var(--color-bg-hero)] relative overflow-hidden">
          {/* Background decorative elements */}
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 50%, var(--color-brand-gold) 0%, transparent 50%), radial-gradient(circle at 80% 20%, var(--color-brand-primary) 0%, transparent 40%)",
            }}
          />
          <div className="relative z-10 max-w-[var(--container-wide)] mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
            <div className="max-w-4xl">
            {/* Gold label */}
            <div className="mb-6">
              <span
                className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.15em] uppercase px-4 py-1.5 rounded-full border"
                style={{
                  color: "var(--color-brand-gold)",
                  borderColor: "var(--color-brand-gold)",
                  backgroundColor: "rgba(var(--color-brand-gold-rgb, 180, 140, 60), 0.08)",
                }}
              >
                Rodzaje spraw
              </span>
            </div>

            {/* H1 */}
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-bold font-display leading-tight mb-6"
              style={{
                fontFamily: "var(--font-display)",
                color: "#f5f0e8",
              }}
            >
              12 kategorii spraw —{" "}
              <span style={{ color: "var(--color-brand-gold)" }}>
                jedna platforma
              </span>
            </h1>

            {/* Subtitle */}
            <p
              className="text-lg sm:text-xl max-w-2xl mb-10 leading-relaxed"
              style={{ color: "rgba(245, 240, 232, 0.65)" }}
            >
              Niezależnie od tego, czy masz problem z pracownikiem, umową, sąsiadem czy urzędem — e-kancelaria obsługuje wszystkie kategorie polskich spraw prawnych. Analiza w ~15 minut, bez wychodzenia z domu.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap gap-4 mb-14">
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold rounded-[var(--radius-button)] transition-all duration-200 hover:opacity-90 hover:-translate-y-0.5 active:translate-y-0"
                style={{
                  backgroundColor: "var(--color-brand-gold)",
                  color: "#0c1f14",
                }}
              >
                Złóż sprawę
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/cennik"
                className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold rounded-[var(--radius-button)] border transition-all duration-200 hover:bg-white/10"
                style={{
                  color: "rgba(245, 240, 232, 0.85)",
                  borderColor: "rgba(245, 240, 232, 0.25)",
                }}
              >
                Zobacz cennik
              </Link>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px overflow-hidden rounded-xl border border-white/10 max-w-3xl">
              {[
                { value: "12", label: "kategorii spraw" },
                { value: "~15 min", label: "czas analizy" },
                { value: "od 99 zł", label: "cena startowa" },
                { value: "bez rejestracji", label: "wystarczy e-mail" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="flex flex-col items-center justify-center py-5 px-4 text-center"
                  style={{ backgroundColor: "rgba(255,255,255,0.04)" }}
                >
                  <span
                    className="text-2xl sm:text-3xl font-bold font-display mb-1"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-brand-gold)",
                    }}
                  >
                    {stat.value}
                  </span>
                  <span
                    className="text-xs"
                    style={{ color: "rgba(245,240,232,0.5)" }}
                  >
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
            </div>
          </div>
        </section>

        {/* ─── SECTION 2: 12 CASE TYPE CARDS ───────────────────────────── */}
        <CaseTypesGrid />

        {/* ─── SECTION 3: JAK TO DZIAŁA ─────────────────────────────────── */}
        <section className="bg-[var(--color-bg-hero)] py-20 lg:py-28 relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.025]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 70% 50%, var(--color-brand-gold) 0%, transparent 50%)",
            }}
          />
          <div className="relative z-10 max-w-[var(--container-wide)] mx-auto px-4 sm:px-6 lg:px-8">
            {/* Section header */}
            <div className="text-center mb-14">
              <p
                className="text-xs font-semibold tracking-[0.15em] uppercase mb-3"
                style={{ color: "var(--color-brand-gold)" }}
              >
                Prosty proces
              </p>
              <h2
                className="text-3xl sm:text-4xl font-bold font-display mb-4"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "#f5f0e8",
                }}
              >
                Jak to działa dla każdej sprawy
              </h2>
              <p
                className="text-base max-w-xl mx-auto"
                style={{ color: "rgba(245,240,232,0.6)" }}
              >
                Ten sam prosty proces niezależnie od kategorii sprawy. Trzy kroki i analiza gotowa.
              </p>
            </div>

            {/* Steps */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              {steps.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <div key={step.num} className="relative flex flex-col items-center text-center">
                    {/* Connector line */}
                    {idx < steps.length - 1 && (
                      <div
                        className="hidden md:block absolute top-10 left-[calc(50%+2.75rem)] right-0 h-px"
                        style={{
                          background:
                            "linear-gradient(90deg, rgba(245,240,232,0.2), transparent)",
                        }}
                      />
                    )}
                    {/* Step number */}
                    <span
                      className="text-xs font-bold tracking-widest uppercase mb-3 block"
                      style={{ color: "var(--color-brand-gold)" }}
                    >
                      {step.num}
                    </span>
                    {/* Icon circle */}
                    <div
                      className="w-20 h-20 rounded-2xl flex items-center justify-center mb-5"
                      style={{
                        background: "rgba(255,255,255,0.06)",
                        border: "1px solid rgba(255,255,255,0.1)",
                      }}
                    >
                      <Icon
                        className="w-9 h-9"
                        style={{ color: "var(--color-brand-gold)" }}
                      />
                    </div>
                    {/* Time badge */}
                    <span
                      className="text-xs px-2.5 py-1 rounded-full mb-3 font-medium"
                      style={{
                        background: "rgba(var(--color-brand-gold-rgb, 180,140,60), 0.12)",
                        color: "var(--color-brand-gold)",
                      }}
                    >
                      {step.time}
                    </span>
                    {/* Title */}
                    <h3
                      className="text-xl font-bold mb-3"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "#f5f0e8",
                      }}
                    >
                      {step.title}
                    </h3>
                    {/* Description */}
                    <p
                      className="text-sm leading-relaxed"
                      style={{ color: "rgba(245,240,232,0.6)" }}
                    >
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ─── SECTION 4: JAKI PAKIET ───────────────────────────────────── */}
        <section className="bg-[var(--color-bg-page)] py-20 lg:py-28">
          <div className="max-w-[var(--container-wide)] mx-auto px-4 sm:px-6 lg:px-8">
            {/* Section header */}
            <div className="text-center mb-14">
              <p
                className="text-xs font-semibold tracking-[0.15em] uppercase mb-3"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Dopasuj pakiet
              </p>
              <h2
                className="text-3xl sm:text-4xl font-bold font-display mb-4"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Jaki pakiet wybrać?
              </h2>
              <p
                className="text-base max-w-xl mx-auto"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Nie wiesz co wybrać? Dopasuj pakiet do rodzaju sprawy. Zawsze możesz skonsultować się z asystentem.
              </p>
            </div>

            {/* Package cards — 6 pakietów standardowych w grid 3×2 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="group relative flex flex-col rounded-2xl border overflow-hidden bg-[var(--color-bg-surface)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40"
                  style={{
                    borderColor: pkg.highlight
                      ? "var(--color-brand-gold)"
                      : "var(--color-border-subtle)",
                    boxShadow: pkg.highlight
                      ? "0 0 0 2px var(--color-brand-gold), 0 10px 40px -10px rgba(174,138,56,0.25)"
                      : undefined,
                  }}
                >
                  {/* Hover glow */}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />

                  {/* Logo w rogu — spójnie z resztą marki */}
                  <div className="absolute top-4 right-5 text-[10px] font-bold opacity-30 select-none z-10">
                    <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
                    <span className="text-[var(--color-brand-gold)]">.app</span>
                  </div>

                  {pkg.highlight && (
                    <div
                      className="h-1 w-full"
                      style={{
                        background:
                          "linear-gradient(90deg, var(--color-brand-primary), var(--color-brand-gold))",
                      }}
                    />
                  )}
                  <div className="relative p-6 flex flex-col flex-1">
                    {/* Badge */}
                    <span
                      className={`self-start text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full mb-4 ${pkg.badgeBg}`}
                    >
                      {pkg.badge}
                    </span>
                    {/* Name + price */}
                    <h3
                      className="text-xl font-bold font-display text-[var(--color-text-primary)] mb-1"
                    >
                      {pkg.name}
                    </h3>
                    <p className="text-xs text-[var(--color-text-muted)] mb-3">{pkg.tagline}</p>
                    <div className="flex items-baseline gap-1.5 mb-4">
                      <span className="text-3xl font-bold font-display text-[var(--color-brand-gold)]">
                        {pkg.price}
                      </span>
                      {pkg.id !== "demo" && (
                        <span className="text-xs text-[var(--color-text-muted)]">jednorazowo</span>
                      )}
                    </div>
                    <div className="h-px w-full mb-4 bg-[var(--color-border-subtle)]" />
                    {/* Case list */}
                    <ul className="space-y-2 flex-1 mb-6">
                      {pkg.cases.map((c) => (
                        <li key={c} className="flex items-start gap-2 text-sm">
                          <CheckCircle2
                            className="w-4 h-4 mt-0.5 flex-shrink-0 text-[var(--color-brand-primary)]"
                          />
                          <span className="text-[var(--color-text-secondary)] leading-snug">
                            {c}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {/* CTA */}
                    <Link
                      href={`/zgloszenie?pakiet=${pkg.id}`}
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 text-sm font-semibold rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-[var(--color-text-primary)] transition-all duration-200 hover:bg-[var(--color-brand-primary)] hover:text-white hover:border-[var(--color-brand-primary)]"
                    >
                      Wybierz {pkg.name}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* Konsultacja ekspercka — Premium pakiet osobno */}
            <div className="mt-8 max-w-6xl mx-auto">
              <div className="relative p-7 rounded-2xl border-2 border-[var(--color-brand-gold)] bg-[var(--color-bg-surface)] overflow-hidden shadow-lg">
                {/* Logo w rogu */}
                <div className="absolute top-4 right-5 text-[10px] font-bold opacity-30 select-none">
                  <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
                  <span className="text-[var(--color-brand-gold)]">.app</span>
                </div>
                <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
                  <div className="flex-1">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-[var(--color-brand-gold)]/20 text-[var(--color-brand-gold-dark)] mb-3">
                      ⭐ Premium
                    </span>
                    <h3 className="text-2xl font-bold font-display mb-1">
                      Konsultacja ekspercka
                    </h3>
                    <p className="text-sm text-[var(--color-text-secondary)] mb-3">
                      Dla spraw o najwyższej stawce — indywidualna analiza prowadzona osobiście,
                      pisemna odpowiedź eksperta w 24h. Zawiera pełny Pakiet Sprawy.
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Sprawy majątkowe 100k+ zł · Apelacje · Kasacje · Skomplikowane spadkowe
                    </p>
                  </div>
                  <div className="shrink-0 text-right md:text-left flex flex-col md:items-end">
                    <span className="text-4xl font-bold font-display text-[var(--color-brand-gold)] mb-3">
                      1 000 zł
                    </span>
                    <Link
                      href="/zgloszenie?pakiet=konsultacja-ekspercka"
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-bold rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white hover:opacity-90 transition-opacity"
                    >
                      Zamów konsultację
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Note */}
            <p
              className="text-center text-sm mt-8"
              style={{ color: "var(--color-text-muted)" }}
            >
              Nie jesteś pewien? Możesz skonsultować sprawę bezpłatnie z asystentem przed zakupem.{" "}
              <Link
                href="/zgloszenie"
                className="underline underline-offset-2 hover:opacity-80 transition-opacity"
                style={{ color: "var(--color-brand-primary)" }}
              >
                Zapytaj teraz →
              </Link>
            </p>
          </div>
        </section>

        {/* ─── SECTION 5: FINAL CTA ─────────────────────────────────────── */}
        <section className="bg-[var(--color-bg-hero)] py-20 lg:py-28 relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at center, var(--color-brand-gold) 0%, transparent 60%)",
            }}
          />
          <div className="relative z-10 max-w-[var(--container-wide)] mx-auto px-4 sm:px-6 lg:px-8 text-center">
            {/* Label */}
            <span
              className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.15em] uppercase px-4 py-1.5 rounded-full border mb-8"
              style={{
                color: "var(--color-brand-gold)",
                borderColor: "rgba(180,140,60,0.35)",
                backgroundColor: "rgba(180,140,60,0.06)",
              }}
            >
              Zacznij teraz
            </span>

            {/* Heading */}
            <h2
              className="text-4xl sm:text-5xl lg:text-6xl font-bold font-display mb-6 max-w-3xl mx-auto leading-tight"
              style={{
                fontFamily: "var(--font-display)",
                color: "#f5f0e8",
              }}
            >
              Masz sprawę?{" "}
              <span style={{ color: "var(--color-brand-gold)" }}>
                Zacznij teraz
              </span>
            </h2>

            {/* Subtitle */}
            <p
              className="text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed"
              style={{ color: "rgba(245,240,232,0.6)" }}
            >
              Wypełnij formularz w 2 minuty. Analiza gotowa w ~15 minut. Prawnik do ręki, bez wychodzenia z domu.
            </p>

            {/* Buttons */}
            <div className="flex flex-wrap gap-4 justify-center mb-12">
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-2 px-8 py-4 text-sm font-bold rounded-[var(--radius-button)] transition-all duration-200 hover:opacity-90 hover:-translate-y-0.5 active:translate-y-0"
                style={{
                  backgroundColor: "var(--color-brand-gold)",
                  color: "#0c1f14",
                }}
              >
                Złóż sprawę
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-2 px-8 py-4 text-sm font-semibold rounded-[var(--radius-button)] border transition-all duration-200 hover:bg-white/10"
                style={{
                  color: "rgba(245,240,232,0.85)",
                  borderColor: "rgba(245,240,232,0.25)",
                }}
              >
                Zapytaj asystenta
              </Link>
            </div>

            {/* Trust signals */}
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
              {[
                "Bez rejestracji",
                "Bezpieczna płatność",
                "Gwarancja zwrotu przy błędzie",
                "Konsultacja z prawnikiem — pakiet dodatkowy",
              ].map((trust) => (
                <span
                  key={trust}
                  className="flex items-center gap-2 text-sm"
                  style={{ color: "rgba(245,240,232,0.5)" }}
                >
                  <span
                    className="w-1 h-1 rounded-full flex-shrink-0"
                    style={{ backgroundColor: "var(--color-brand-gold)" }}
                  />
                  {trust}
                </span>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
