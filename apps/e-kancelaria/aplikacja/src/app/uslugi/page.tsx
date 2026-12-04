// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, MapPin } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { breadcrumbSchema } from "@/lib/schema";
import { cities } from "@/data/cities";
import { topics } from "@/data/topics";
import PrzepisyWSprawach from "@/components/seo/PrzepisyWSprawach";

/* ─── METADATA ──────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: "Usługi prawne online — analiza i pisma",
  description:
    "Usługi prawne online: pozew o rozwód, alimenty, sprzeciw od nakazu zapłaty, spadek, prawo pracy, windykacja — w 15 miastach.",
  keywords: [
    "usługi prawne online",
    "pomoc prawna w Polsce",
    "pisma procesowe miasta",
    "kancelaria online polska",
    "porady prawne wszystkie miasta",
  ],
  alternates: { canonical: "https://e-kancelaria.app/uslugi" },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: "Usługi prawne",
    description:
      "Pełna lista usług prawnych e-kancelaria.app w 15 miastach. Sprzeciw od nakazu zapłaty, rozwód, alimenty, spadki, pisma procesowe — gotowe pisma online od 399 zł netto.",
    url: "https://e-kancelaria.app/uslugi",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
  },
};

/* ─── PAGE ──────────────────────────────────────────────────────────────── */

export default function UslugiHubPage() {
  const breadcrumbs = breadcrumbSchema([
    { name: "Start", url: "/" },
    { name: "Usługi", url: "/uslugi" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />

      <Navbar />
      <main id="main-content">
        {/* HERO */}
        <header
          className="relative pt-[112px] pb-12"
          style={{ background: "var(--color-bg-hero)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6">
            <nav
              className="flex items-center gap-2 mb-6 text-sm"
              aria-label="Nawigacja okruszkowa"
            >
              <Link href="/" style={{ color: "var(--color-text-light-muted)" }}>
                Strona główna
              </Link>
              <ChevronRight size={14} style={{ color: "var(--color-text-light-muted)" }} />
              <span style={{ color: "var(--color-text-light-secondary)" }}>Usługi</span>
            </nav>

            <h1
              className="font-display text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight mb-5"
              style={{ color: "var(--color-text-light-primary)" }}
            >
              Pełna mapa usług prawnych —{" "}
              <span style={{ color: "var(--color-brand-secondary)" }}>
                {cities.length} miast, {topics.length} typów spraw
              </span>
            </h1>

            <p
              className="text-lg md:text-xl leading-relaxed max-w-3xl"
              style={{ color: "var(--color-text-light-secondary)" }}
            >
              Każda usługa prawna e-kancelaria.app jest dostępna w {cities.length}{" "}
              największych miastach w Polsce. Wybierz rodzaj sprawy i miasto —
              otrzymasz gotowe pismo procesowe ze wskazaniem właściwego sądu, w
              15 minut, od 399 zł netto.
            </p>
          </div>
        </header>

        {/* ── Topics grid ─────────────────────────────────────────── */}
        <section className="mx-auto max-w-[var(--container-wide)] px-6 py-14">
          {topics.map((topic) => (
            <div key={topic.slug} className="mb-12">
              <div className="flex items-baseline justify-between flex-wrap gap-2 mb-5 border-b border-[var(--color-border-subtle)] pb-3">
                <h2 className="font-display text-2xl md:text-3xl font-bold text-[var(--color-text-primary)]">
                  {topic.name} —{" "}
                  <span style={{ color: "var(--color-brand-primary)" }}>
                    wszystkie miasta
                  </span>
                </h2>
                <span className="text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
                  {topic.courtType === "okregowy"
                    ? "Sąd okręgowy"
                    : "Sąd rejonowy"}{" "}
                  · Opłata sądowa:{" "}
                  {topic.filingFeePln === 0 ? "zwolnione" : `${topic.filingFeePln} zł`}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {cities.map((city) => (
                  <Link
                    key={city.slug}
                    href={`/${topic.slug}/${city.slug}`}
                    className="group flex items-center gap-2 px-3 py-2.5 rounded-[var(--radius-button)] border border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-bg-card)] transition"
                  >
                    <MapPin
                      size={14}
                      className="shrink-0 text-[var(--color-brand-primary)] opacity-60 group-hover:opacity-100 transition"
                    />
                    <span className="text-sm font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)]">
                      {topic.shortName} {city.name}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* ── Miasta hub ──────────────────────────────────────────── */}
        <section
          className="border-t border-[var(--color-border-subtle)]"
          style={{ background: "var(--color-bg-card)" }}
        >
          <div className="mx-auto max-w-[var(--container-wide)] px-6 py-12">
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[var(--color-text-primary)] mb-4">
              Pomoc prawna w mieście — strony lokalne
            </h2>
            <p className="text-[var(--color-text-secondary)] mb-6 max-w-3xl">
              Każda strona miejska zawiera szczegółowe informacje o właściwych
              sądach (rejonowym i okręgowym), lokalnym kontekście prawnym, FAQ
              specyficznym dla mieszkańców tego miasta oraz cross-linkami do
              powiązanych usług.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {cities.map((city) => (
                <Link
                  key={city.slug}
                  href={`/miasta/${city.slug}`}
                  className="group flex items-center gap-2 px-3 py-2.5 rounded-[var(--radius-button)] bg-white border border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)] transition"
                >
                  <MapPin
                    size={14}
                    className="shrink-0 text-[var(--color-brand-primary)]"
                  />
                  <span className="text-sm font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)]">
                    Pomoc prawna {city.name}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <PrzepisyWSprawach tytul="Przepisy w sprawach, które obsługujemy" className="py-14" />

        {/* ── CTA ─────────────────────────────────────────────────── */}
        <section className="mx-auto max-w-[var(--container-wide)] px-6 py-14">
          <div
            className="rounded-[var(--radius-card)] p-8 md:p-10 grid md:grid-cols-[1fr_auto] gap-6 items-center"
            style={{
              background:
                "linear-gradient(135deg, var(--color-bg-hero) 0%, rgba(15,61,46,0.85) 100%)",
              color: "var(--color-text-light-primary)",
            }}
          >
            <div>
              <p
                className="text-xs font-medium uppercase tracking-[0.2em] mb-2"
                style={{ color: "var(--color-brand-secondary)" }}
              >
                Nie wiesz od czego zacząć?
              </p>
              <h3
                className="font-display text-2xl md:text-3xl font-bold mb-2"
                style={{ color: "var(--color-text-light-primary)" }}
              >
                Wypełnij krótkie zgłoszenie — wskażemy właściwą usługę
              </h3>
              <p
                className="text-sm md:text-base m-0"
                style={{ color: "var(--color-text-light-secondary)" }}
              >
                System sam dobierze właściwy sąd, podstawę prawną i wygeneruje
                pismo procesowe. Od 399 zł netto, w 15 minut, bez wizyty u prawnika.
              </p>
            </div>
            <Link
              href="/zgloszenie"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] font-semibold transition whitespace-nowrap"
              style={{
                background: "var(--color-brand-secondary)",
                color: "var(--color-text-primary)",
              }}
            >
              Rozpocznij analizę
              <ChevronRight size={18} />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
