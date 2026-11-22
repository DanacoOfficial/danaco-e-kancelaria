// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Database, MapPin, Phone, Globe } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { breadcrumbSchema } from "@/lib/schema";
import { citiesBySlug } from "@/data/cities";
import { MIASTA, POBRANO_SADY, ZRODLO_SADOW } from "@/lib/sady-tematu";

export const metadata: Metadata = {
  title: "Legal Atlas — wykaz sądów",
  description:
    "Wykaz sądów apelacyjnych, okręgowych i rejonowych w największych miastach Polski: adres, telefon i strona internetowa. Dane z otwartego rejestru sądów Ministerstwa Sprawiedliwości.",
  keywords: [
    "legal atlas",
    "wykaz sądów",
    "sądy rejonowe adresy",
    "sądy okręgowe adresy",
    "sądy apelacyjne",
    "właściwy sąd",
  ],
  alternates: { canonical: "https://e-kancelaria.app/legal-atlas" },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: "Legal Atlas — wykaz sądów",
    description: "Wykaz sądów w największych miastach Polski: adres, telefon i strona internetowa.",
    url: "https://e-kancelaria.app/legal-atlas",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
  },
};

const breadcrumbs = breadcrumbSchema([
  { name: "Start", url: "/" },
  { name: "Legal Atlas", url: "/legal-atlas" },
]);

type Sad = (typeof MIASTA)[string]["rejonowe"][number];

/** Miasta z wykazu, od największego; miasto spoza katalogu `cities` trafia na koniec pod slugiem. */
const miasta = Object.keys(MIASTA)
  .map((slug) => ({ slug, miasto: citiesBySlug[slug], sady: MIASTA[slug] }))
  .sort((a, b) => (b.miasto?.population ?? 0) - (a.miasto?.population ?? 0));

function KartaSadu({ sad, rodzaj }: { sad: Sad; rodzaj: string }) {
  return (
    <li className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-brand-gold-ink)] mb-1">{rodzaj}</p>
      <p className="font-semibold text-[var(--color-text-primary)] leading-snug">{sad.nazwa}</p>
      <ul className="mt-2 space-y-1 text-sm text-[var(--color-text-secondary)]">
        <li className="flex items-start gap-2">
          <MapPin size={14} className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
          <span>{sad.adres}</span>
        </li>
        {sad.telefon && (
          <li className="flex items-start gap-2">
            <Phone size={14} className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
            <span>{sad.telefon}</span>
          </li>
        )}
        {sad.www && (
          <li className="flex items-start gap-2">
            <Globe size={14} className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
            <a href={sad.www} rel="noopener noreferrer" className="underline hover:no-underline break-all">
              {sad.www.replace(/^https?:\/\//, "")}
            </a>
          </li>
        )}
      </ul>
    </li>
  );
}

export default function LegalAtlasPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />

      <Navbar />
      <main id="main-content" className="bg-[var(--color-bg-page)]">
        {/* ── HERO ────────────────────────────────────────────────────── */}
        <header className="relative overflow-hidden" style={{ background: "var(--color-bg-hero)" }}>
          <div
            className="absolute inset-0 opacity-[0.04] pointer-events-none"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px), repeating-linear-gradient(90deg, transparent, transparent 47px, rgba(255,255,255,0.5) 47px, rgba(255,255,255,0.5) 48px)",
            }}
          />
          <div className="relative mx-auto max-w-[var(--container-wide)] px-6 pt-28 pb-16">
            <div className="max-w-4xl">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
                <span className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold)]">
                  Legal Atlas
                </span>
              </div>

              <h1
                className="text-5xl md:text-6xl font-bold font-display leading-[1.05] mb-6"
                style={{ color: "var(--color-text-light)" }}
              >
                Wykaz <span className="text-[var(--color-brand-gold)]">sądów</span> w największych miastach
              </h1>

              <p className="text-xl leading-relaxed max-w-3xl mb-8" style={{ color: "var(--color-text-light-secondary)" }}>
                Sądy apelacyjne, okręgowe i rejonowe w {miasta.length} największych miastach Polski:
                nazwa, adres, telefon i strona internetowa. Dane pochodzą z otwartego rejestru sądów
                Ministerstwa Sprawiedliwości.
              </p>

              <div className="flex items-center gap-2 text-sm" style={{ color: "var(--color-text-light-muted)" }}>
                <Database size={14} className="text-[var(--color-brand-gold)]" />
                <span>
                  Stan danych: <strong className="text-[var(--color-text-light)]">{POBRANO_SADY}</strong>
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* ── WYKAZ ───────────────────────────────────────────────────── */}
        <section className="py-16">
          <div className="mx-auto max-w-[var(--container-wide)] px-6 space-y-14">
            {miasta.map(({ slug, miasto, sady }) => (
              <div key={slug} id={slug} className="scroll-mt-24">
                <div className="flex flex-wrap items-baseline justify-between gap-3 mb-5">
                  <h2 className="text-2xl md:text-3xl font-bold font-display">{miasto?.name ?? slug}</h2>
                  {miasto && (
                    <Link
                      href={`/miasta/${slug}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--color-brand-primary)] hover:underline"
                    >
                      Pomoc prawna {miasto.nameLocative}
                      <ArrowRight size={14} />
                    </Link>
                  )}
                </div>
                <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sady.apelacyjny && <KartaSadu sad={sady.apelacyjny} rodzaj="Sąd apelacyjny" />}
                  {sady.okregowe.map((sad) => (
                    <KartaSadu key={sad.id} sad={sad} rodzaj="Sąd okręgowy" />
                  ))}
                  {sady.rejonowe.map((sad) => (
                    <KartaSadu key={sad.id} sad={sad} rodzaj="Sąd rejonowy" />
                  ))}
                </ul>
              </div>
            ))}

            <p className="text-xs text-[var(--color-text-muted)] max-w-3xl">
              Źródło: {ZRODLO_SADOW}. Stan na {POBRANO_SADY}.
            </p>
          </div>
        </section>

        {/* ── CTA ──────────────────────────────────────────────────────── */}
        <section className="pb-20">
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <div
              className="relative overflow-hidden p-10 md:p-14 rounded-2xl text-[var(--color-text-light)]"
              style={{ background: "var(--color-bg-hero)" }}
            >
              <div className="relative z-10 max-w-2xl">
                <h2
                  className="text-3xl md:text-4xl font-bold font-display mb-4"
                  style={{ color: "var(--color-text-light)" }}
                >
                  Masz sprawę w sądzie?
                </h2>
                <p className="text-lg mb-8" style={{ color: "var(--color-text-light-secondary)" }}>
                  Opisz sprawę i dołącz dokumenty. Wynik analizy dostaniesz zwykle w ciągu 15 minut.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/zgloszenie"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold hover:opacity-90 transition-opacity"
                  >
                    Zgłoś sprawę — od 149 zł netto
                    <ArrowRight size={16} />
                  </Link>
                  <Link
                    href="/przyklad-analizy"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-[var(--radius-button)] border border-white/30 text-white font-semibold hover:bg-white/10 transition-colors"
                  >
                    Zobacz przykład analizy
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
