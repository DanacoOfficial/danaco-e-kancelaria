import type { Metadata } from "next";
import Link from "next/link";
import { Search, ArrowRight } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { AKTY_PRZEPISOW } from "@/data/przepisy";

export const metadata: Metadata = {
  title: "Przepisy — baza prawa polskiego",
  description:
    "Baza przepisów polskiego prawa: kodeks cywilny, postępowania cywilnego, karny, pracy, rodzinny. Pełne brzmienie artykułów z metryką aktu i orzecznictwem.",
  alternates: { canonical: "https://e-kancelaria.app/przepisy" },
  openGraph: {
    title: "Przepisy — baza prawa polskiego | e-kancelaria.app",
    description: "Pełne brzmienie artykułów najważniejszych kodeksów z metryką aktu.",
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
      <Navbar />
      <main className="min-h-dvh bg-[var(--color-bg)] px-4 pt-28 pb-20">
        <div className="max-w-4xl mx-auto">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            <Link href="/" className="hover:underline">Start</Link> · Przepisy
          </nav>
          <h1 className="text-3xl sm:text-4xl font-semibold mb-4">Baza przepisów prawa polskiego</h1>
          <p className="text-[var(--color-text-secondary)] max-w-2xl mb-10">
            Pełne brzmienie artykułów najważniejszych kodeksów wraz z metryką aktu — stanem obowiązywania i datą wejścia w życie.
            Dane pochodzą z bazy prawa Danaco LEX. Masz sprawę na tle konkretnego przepisu? Zamów jej analizę.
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
                Opisz zagadnienie własnymi słowami — przeszukamy 3,1 mln orzeczeń, przepisy, komentarze i linie orzecznicze.
              </span>
            </span>
            <ArrowRight size={18} className="text-[var(--color-brand-primary)] shrink-0" aria-hidden="true" />
          </Link>

          <ul className="grid gap-4 sm:grid-cols-2">
            {AKTY_PRZEPISOW.map((a) => (
              <li key={a.slug}>
                <Link href={`/przepisy/${a.slug}`}
                  className="block rounded-2xl border border-[var(--color-border)] p-5 hover:border-[var(--color-brand-gold)] transition-colors h-full">
                  <span className="text-xs font-mono text-[var(--color-brand-gold)]">{a.skrot}</span>
                  <h2 className="text-lg font-semibold mt-1 mb-2">{a.nazwa}</h2>
                  <p className="text-sm text-[var(--color-text-muted)] line-clamp-3">{a.wprowadzenie}</p>
                  <span className="text-sm text-[var(--color-brand-gold)] mt-3 inline-block">{a.artykuly.length} artykułów →</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-12 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-6 text-center">
            <p className="text-[var(--color-text-secondary)] mb-4">Potrzebujesz analizy sprawy na tle przepisu?</p>
            <Link href="/zgloszenie" className="inline-block rounded-xl bg-[var(--color-brand-primary)] text-white px-6 py-3 font-medium">
              Zamów analizę — od 149 zł
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
