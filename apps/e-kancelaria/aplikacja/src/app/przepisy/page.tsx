// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { Search, ArrowRight } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import { AKTY_PRZEPISOW, adresArtykulu, numerCzytelny } from "@/data/przepisy";
import { kontekstArtykulu } from "@/data/przepisy-kontekst";

export const metadata: Metadata = {
  title: "Przepisy online — baza prawa polskiego",
  description:
    "Przepisy online: kodeksy i akty prawne z pełnym brzmieniem artykułów, stanem obowiązywania i datą wejścia w życie. Baza przepisów LEX — DanacoLex.",
  alternates: { canonical: "https://e-kancelaria.app/przepisy" },
  openGraph: {
    title: "Przepisy online — baza prawa polskiego | e-kancelaria.app",
    description: "Kodeksy i akty prawne online: pełne brzmienie artykułów z metryką aktu. Baza przepisów LEX — DanacoLex.",
    url: "https://e-kancelaria.app/przepisy",
    siteName: "e-kancelaria.app",
    locale: "pl_PL",
    type: "website",
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630, alt: "Przepisy — e-kancelaria.app" }],
  },
};

export default function PrzepisyHub() {
  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Przepisy", url: "/przepisy" }]} />
      <Navbar />
      <main id="main-content" tabIndex={-1} className="min-h-dvh bg-[var(--color-bg)] px-4 pt-28 pb-20">
        <div className="max-w-4xl mx-auto">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            <Link href="/" className="hover:underline">Start</Link> · Przepisy
          </nav>
          <h1 className="text-3xl sm:text-4xl font-semibold mb-4">Baza przepisów prawa polskiego online</h1>
          <p className="text-[var(--color-text-secondary)] max-w-2xl mb-10">
            Kodeksy i akty prawne online: pełne brzmienie artykułów najważniejszych kodeksów wraz z metryką aktu — stanem obowiązywania i datą wejścia w życie.
            Dane pochodzą z bazy prawa Danaco LEX (DanacoLex); przeglądanie repozytorium jest bez opłat. Masz sprawę na tle konkretnego przepisu? Zamów jej analizę.
          </p>
          {/* Wejscie do wyszukiwarki — dla osoby, ktora nie wie, w ktorym
              kodeksie szukac, lista aktow jest slepym zaulkiem. */}
          <Link
            href="/przepisy/szukaj"
            className="flex items-center gap-4 rounded-2xl border border-[var(--color-brand-primary)]/30 bg-[var(--color-brand-50)] p-5 mb-10 hover:border-[var(--color-brand-primary)] transition-colors"
          >
            <span className="inline-flex w-11 h-11 rounded-full bg-white items-center justify-center shrink-0">
              <Search size={19} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
            </span>
            <span className="flex-1">
              <span className="block font-semibold">Wyszukiwarka Danaco LEX</span>
              <span className="block text-sm text-[var(--color-text-secondary)]">
                Opisz zagadnienie własnymi słowami — przeszukamy 2,8 mln orzeczeń, przepisy, komentarze i linie orzecznicze.
              </span>
            </span>
            <ArrowRight size={18} className="text-[var(--color-brand-primary)] shrink-0" aria-hidden="true" />
          </Link>


          {/* Wejścia do pozostałych zbiorów bazy — repozytorium jest drzewem
              całej bazy, a nie listą sześciu kodeksów. */}
          <section className="mb-10">
            <h2 className="text-lg font-semibold mb-3">Cała baza Danaco LEX</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                { adres: "/repozytorium/drzewo", nazwa: "Drzewo aktów prawnych", opis: "Publikator → rocznik → akt — cały zbiór, nie tylko kodeksy." },
                { adres: "/repozytorium/orzecznictwo", nazwa: "Orzecznictwo", opis: "Dziedzina prawa → rodzaj sądu → sąd." },
                { adres: "/komentarze", nazwa: "Komentarze", opis: "Opracowania doktryny przy artykułach." },
                { adres: "/linie", nazwa: "Linie orzecznicze", opis: "Poglądy sądów w jednym zagadnieniu." },
                { adres: "/klauzule", nazwa: "Klauzule niedozwolone", opis: "Rejestr postanowień wzorców umów." },
                { adres: "/zagadnienia", nazwa: "Zagadnienia prawne", opis: "Wejście od strony dziedziny prawa." },
              ].map((w) => (
                <li key={w.adres}>
                  <Link
                    href={w.adres}
                    className="block h-full rounded-2xl border border-[var(--color-border)] p-4 hover:border-[var(--color-brand-gold)] transition-colors"
                  >
                    <span className="block font-medium">{w.nazwa}</span>
                    <span className="block text-sm text-[var(--color-text-muted)] mt-1">{w.opis}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* Każdy kodeks z listą artykułów: hub miał 0 linków do artykułów (SEO-GOOGLE-1). */}
          <ul className="grid gap-4 sm:grid-cols-2">
            {AKTY_PRZEPISOW.map((a) => (
              <li key={a.slug} className="rounded-2xl border border-[var(--color-border)] p-5 h-full">
                <span className="text-xs font-mono text-[var(--color-brand-gold-ink)]">{a.skrot}</span>
                <h2 className="text-lg font-semibold mt-1 mb-2">
                  <Link href={`/przepisy/${a.slug}`} className="hover:underline">{a.nazwa}</Link>
                </h2>
                <p className="text-sm text-[var(--color-text-muted)] line-clamp-3 mb-3">{a.wprowadzenie}</p>
                <ul className="flex flex-wrap gap-1.5" aria-label={`Artykuły ${a.nazwaDopelniacz}`}>
                  {a.artykuly.map((n) => {
                    const opis = kontekstArtykulu(a.slug, n).opisy[0];
                    return (
                      <li key={n}>
                        <Link
                          href={adresArtykulu(a.slug, n)}
                          title={opis}
                          className="inline-block rounded-full border border-[var(--color-border)] px-3 py-1.5 text-sm hover:border-[var(--color-brand-gold)] transition-colors"
                        >
                          Art. {numerCzytelny(n, a.slug)}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
          <div className="mt-12 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-6 text-center">
            <p className="text-[var(--color-text-secondary)] mb-4">Potrzebujesz analizy sprawy na tle przepisu?</p>
            <Link href="/zgloszenie" className="inline-block rounded-xl bg-[var(--color-brand-primary)] text-white px-6 py-3 font-medium">
              Zamów analizę — od 149 zł netto
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
