// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ContactB2BForm from "@/components/form/ContactB2BForm";
import ZamowProdukt from "@/components/produkty/ZamowProdukt";
import {
  Zap,
  Code2,
  Shield,
  BarChart3,
  FileText,
  Layers,
  ArrowRight,
  Check,
} from "lucide-react";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import { CZAS_ODPOWIEDZI_B2B, PAKIETY_B2B, opisCenyPakietuB2B } from "@/data/pakiety-b2b";
import { formatKwoty } from "@/lib/produkty";
import { adresStrefy } from "@/lib/strefa-klienta";

export const metadata: Metadata = {
  title: "Dla kancelarii prawnych",
  description:
    `Silnik analizy prawnej dla kancelarii adwokackich i radcowskich. Analizy i pisma w panelu i przez REST API, rozliczane pakietami kredytów w EUR, od ${formatKwoty(PAKIETY_B2B[0].nettoGr, "eur")} netto.`,
  alternates: {
    canonical: "https://e-kancelaria.app/dla-kancelarii",
  },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: "Dla kancelarii prawnych",
    description:
      "Silnik analizy prawnej dla profesjonalistów. Panel kancelarii i REST API, pakiety kredytów bez abonamentu.",
    url: "https://e-kancelaria.app/dla-kancelarii",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
  },
};

const features = [
  {
    icon: Zap,
    title: "Analiza do 15 minut",
    desc: "Zlecasz analizę z panelu konta albo przez API. Silnik e-kancelaria.app analizuje pismo procesowe zwykle w ciągu 15 minut, a wynik trafia do panelu.",
  },
  {
    icon: Code2,
    title: "Integracja API",
    desc: "REST API z kluczem konta: zlecenie analizy, stan i wynik, saldo kredytów. Klucze tworzysz i unieważniasz w panelu.",
  },
  {
    icon: Shield,
    title: "Rozliczenie kredytami",
    desc: "Bez abonamentu i bez limitu analiz w miesiącu. Kupujesz pakiet kredytów, a każda analiza i każde pismo zużywa kredyty z salda konta.",
  },
  {
    icon: Layers,
    title: "Baza prawa Danaco LEX",
    desc: "Ten sam silnik co w e-kancelaria.app — analiza oparta na przepisach i orzecznictwie z bazy Danaco LEX, z odwołaniami do źródeł.",
  },
  {
    icon: BarChart3,
    title: "Panel kancelarii",
    desc: "Historia analiz zleconych na kredyty, saldo kredytów i klucze API w panelu konta.",
  },
  {
    icon: FileText,
    title: "Generowanie pism",
    desc: "Sprzeciwy, apelacje, odpowiedzi na pozew — z petitum, komparycją i uzasadnieniem, w PDF.",
  },
];

export default function DlaKancelariiPage() {
  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Dla kancelarii", url: "/dla-kancelarii" }]} />
      <Navbar />
      <main id="main-content">

        {/* ── HERO ─────────────────────────────────────────────────────────── */}
        <section className="relative pt-[112px] pb-24 overflow-hidden bg-[var(--color-bg-hero)]">
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.04]"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at 30% 60%, var(--color-brand-gold) 0%, transparent 55%), radial-gradient(ellipse at 80% 20%, var(--color-brand-primary) 0%, transparent 45%)",
            }}
          />
          <div className="relative z-10 mx-auto max-w-[var(--container-wide)] px-6">
            <div className="max-w-3xl">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-px bg-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--color-brand-gold)]">
                  e-kancelaria.app — dla profesjonalistów
                </span>
              </div>

              <h1
                className="text-5xl md:text-6xl lg:text-7xl font-bold font-display leading-[1.05] mb-6"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-light)",
                }}
              >
                Silnik analizy dla{" "}
                <span style={{ color: "var(--color-brand-gold)" }}>
                  Twojej kancelarii
                </span>
              </h1>

              <p
                className="text-xl leading-relaxed mb-10 max-w-2xl"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                Ten sam silnik analizy prawnej co w e-kancelaria.app — w panelu konta i przez REST API dla kancelarii adwokackich i radcowskich. Płacisz za wykonane analizy i pisma, z pakietu kredytów.
              </p>

              <div className="flex flex-wrap gap-4">
                <a
                  href="#kontakt"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-[var(--color-text-primary)] transition-all hover:opacity-90"
                  style={{ background: "var(--color-brand-gold)" }}
                >
                  Umów demo
                  <ArrowRight size={18} />
                </a>
                <a
                  href="#kontakt"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold border transition-colors"
                  style={{
                    borderColor: "rgba(245,240,232,0.2)",
                    color: "var(--color-text-light-secondary)",
                  }}
                >
                  Zapytaj o API
                </a>
              </div>
              <p className="mt-6 text-sm" style={{ color: "var(--color-text-light-secondary)" }}>
                Wolisz e-mail?{" "}
                <a href="mailto:kancelarie@e-kancelaria.app" className="underline">kancelarie@e-kancelaria.app</a>
              </p>
            </div>
          </div>
        </section>

        {/* ── FEATURES ─────────────────────────────────────────────────────── */}
        <section className="py-24 bg-[var(--color-bg-page)]">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div className="mb-16">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-px bg-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--color-brand-gold-ink)]">
                  Możliwości
                </span>
              </div>
              <h2
                className="text-4xl md:text-5xl font-bold font-display"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                Co dostaje kancelaria
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((f, i) => (
                <div
                  key={f.title}
                  className="group p-6 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-lg relative overflow-hidden"
                  style={{
                    background: "var(--color-bg-surface)",
                    borderColor: "var(--color-border-subtle)",
                  }}
                >
                  {/* Background number */}
                  <div
                    aria-hidden="true"
                    data-numer={String(i + 1).padStart(2, "0")}
                    className="numer-tla absolute -bottom-3 -right-1 text-[6rem] font-bold leading-none opacity-[0.04] transition-all duration-500 group-hover:opacity-[0.07] group-hover:scale-110"
                    style={{ fontFamily: "var(--font-display)", color: "var(--color-brand-primary)" }}
                  />
                  {/* Hover glow */}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/[0.04] via-transparent to-transparent" />

                  <div className="relative z-10 w-11 h-11 rounded-xl flex items-center justify-center mb-5 transition-all duration-300 group-hover:scale-110"
                    style={{ background: "rgba(var(--color-brand-primary-rgb,20,60,30),0.08)" }}
                  >
                    <f.icon size={20} className="text-[var(--color-brand-primary)]" />
                  </div>
                  <h3
                    className="relative z-10 text-base font-bold mb-2 transition-colors duration-200 group-hover:text-[var(--color-brand-primary)]"
                    style={{ color: "var(--color-text-primary)" }}
                  >
                    {f.title}
                  </h3>
                  <p className="relative z-10 text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                    {f.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── PLANS ────────────────────────────────────────────────────────── */}
        <section id="plany" className="py-24 bg-[var(--color-bg-hero)] relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.025] pointer-events-none"
            style={{ backgroundImage: "radial-gradient(ellipse at 70% 50%, var(--color-brand-gold) 0%, transparent 60%)" }}
          />
          <div className="relative z-10 mx-auto max-w-[var(--container-wide)] px-6">
            <div className="text-center mb-16">
              <div className="flex items-center justify-center gap-3 mb-5">
                <div className="w-8 h-px bg-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--color-brand-gold)]">
                  Pakiety kredytów B2B
                </span>
                <div className="w-8 h-px bg-[var(--color-brand-gold)]" />
              </div>
              <h2
                className="text-4xl md:text-5xl font-bold font-display mb-4"
                style={{ fontFamily: "var(--font-display)", color: "var(--color-text-light)" }}
              >
                Wybierz pakiet kredytów
              </h2>
              <p style={{ color: "var(--color-text-light-secondary)" }}>
                Ceny netto w EUR, płatność jednorazowa. Kredyty trafiają na konto kancelarii i nie odnawiają się automatycznie.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              {PAKIETY_B2B.map((plan) => (
                <div
                  key={plan.nazwa}
                  className="flex flex-col rounded-2xl border overflow-hidden transition-all duration-200 hover:-translate-y-1"
                  style={{
                    background: plan.wyrozniony ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.03)",
                    borderColor: plan.wyrozniony ? "var(--color-brand-gold)" : "rgba(255,255,255,0.1)",
                    boxShadow: plan.wyrozniony ? "0 0 0 1px var(--color-brand-gold)" : undefined,
                  }}
                >
                  {plan.wyrozniony && (
                    <div className="h-1 w-full" style={{ background: "linear-gradient(90deg, var(--color-brand-primary), var(--color-brand-gold))" }} />
                  )}
                  <div className="p-6 flex flex-col flex-1">
                    <h3
                      className="text-xl font-bold mb-1"
                      style={{ fontFamily: "var(--font-display)", color: "var(--color-text-light)" }}
                    >
                      {plan.nazwa}
                    </h3>
                    <p className="text-2xl font-bold mb-5" style={{ color: "var(--color-brand-gold)" }}>
                      {opisCenyPakietuB2B(plan)}
                    </p>
                    <ul className="space-y-2.5 mb-8 flex-1">
                      {plan.zakres.map((item) => (
                        <li key={item} className="flex items-center gap-2 text-sm" style={{ color: "var(--color-text-light-secondary)" }}>
                          <Check size={14} className="shrink-0" style={{ color: "var(--color-brand-primary)" }} />
                          {item}
                        </li>
                      ))}
                    </ul>
                    <ZamowProdukt
                      produktId={plan.id}
                      etykieta="Kup pakiet"
                      kontur
                      akcent="var(--color-brand-gold)"
                      zamiast={
                        <Link
                          href={adresStrefy("/panel/plan#pakiety-b2b")}
                          className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-[var(--radius-button)] text-sm font-semibold border transition-colors hover:bg-[var(--color-brand-primary)] hover:text-white hover:border-[var(--color-brand-primary)]"
                          style={{
                            borderColor: plan.wyrozniony ? "var(--color-brand-gold)" : "rgba(255,255,255,0.15)",
                            color: plan.wyrozniony ? "var(--color-brand-gold)" : "var(--color-text-light-secondary)",
                          }}
                        >
                          Zaloguj się i kup pakiet
                        </Link>
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FORMULARZ KONTAKTOWY ─────────────────────────────────────── */}
        <section className="py-20 bg-[var(--color-bg-page)]">
          <div className="mx-auto max-w-3xl px-6">
            <div className="text-center mb-10">
              <h2
                className="text-3xl md:text-4xl font-bold font-display mb-4"
                style={{ fontFamily: "var(--font-display)", color: "var(--color-text-primary)" }}
              >
                Gotowy na wdrożenie?
              </h2>
              <p className="max-w-xl mx-auto" style={{ color: "var(--color-text-secondary)" }}>
                Wypełnij formularz — odpowiemy {CZAS_ODPOWIEDZI_B2B} z ofertą dopasowaną do wielkości kancelarii.
              </p>
            </div>
            <ContactB2BForm type="kancelaria" />
          </div>
        </section>

      </main>
      <Footer />
    </>
  );
}
