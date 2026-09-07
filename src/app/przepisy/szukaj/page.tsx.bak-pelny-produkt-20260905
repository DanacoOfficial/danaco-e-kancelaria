import type { Metadata } from "next";
import Link from "next/link";
import { Database, ArrowLeft } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Wyszukiwarka from "./Wyszukiwarka";
import { czyZalogowany } from "@/lib/sesja";

// Strona żyje z interakcji, a wyniki zależą od zapytania — nie ma czego
// indeksować, a robots.txt i tak wyłącza tę ścieżkę.
export const metadata: Metadata = {
  title: "Wyszukiwarka prawa Danaco LEX",
  description:
    "Przeszukaj bazę Danaco LEX: 3,1 mln orzeczeń, 870 tys. artykułów aktów prawnych, komentarze i linie orzecznicze. Wyszukiwanie po słowach i po znaczeniu.",
  robots: { index: false, follow: true },
  alternates: { canonical: "https://e-kancelaria.app/przepisy/szukaj" },
};

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ q?: string }>;
}

export default async function StronaWyszukiwarki({ searchParams }: Props) {
  const { q } = await searchParams;
  const zapytanie = (q || "").slice(0, 300);
  const zalogowany = await czyZalogowany();

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-20">
        <div className="mx-auto max-w-4xl px-6">
          <Link
            href="/przepisy"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-brand-primary)] transition-colors mb-6"
          >
            <ArrowLeft size={14} aria-hidden="true" /> Strefa przepisów
          </Link>

          <div className="flex items-start gap-3 mb-2">
            <div className="hidden sm:inline-flex w-11 h-11 rounded-full bg-[var(--color-brand-50)] items-center justify-center shrink-0">
              <Database size={20} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold font-display leading-tight">
                Wyszukiwarka prawa Danaco LEX
              </h1>
              <p className="text-[var(--color-text-secondary)] mt-1.5">
                3,1 mln orzeczeń · 870 tys. artykułów · komentarze i linie orzecznicze
              </p>
            </div>
          </div>

          <div className="mt-8">
            {zalogowany ? (
              <Wyszukiwarka zapytaniePoczatkowe={zapytanie} />
            ) : (
              /* Baza jest bezplatna, ale po rejestracji. Zaproszenie zamiast
                 pola wyszukiwania — pole, ktore po kliknieciu odmawia, jest
                 gorsze niz jasna informacja z gory. */
              <div className="rounded-[var(--radius-card)] border border-[var(--color-brand-gold)]/35 bg-[var(--color-bg-surface)] p-8 text-center">
                <Database size={28} className="mx-auto text-[var(--color-brand-gold)] mb-4" aria-hidden="true" />
                <h2 className="font-display text-2xl font-bold mb-3 text-[var(--color-text-primary)]">
                  Wyszukiwarka jest bezpłatna — wymaga tylko konta
                </h2>
                <p className="text-base text-[var(--color-text-secondary)] max-w-xl mx-auto mb-6">
                  Załóż konto, żeby przeszukiwać bazę Danaco LEX: orzeczenia, artykuły aktów
                  prawnych, komentarze i linie orzecznicze. Bez opłat i bez hasła — wystarczy
                  adres e-mail, na który przyjdzie odsyłacz do logowania.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Link
                    href={`/zaloguj?powrot=${encodeURIComponent(
                      zapytanie ? `/przepisy/szukaj?q=${zapytanie}` : "/przepisy/szukaj",
                    )}`}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm hover:bg-[var(--color-brand-primary-hover)] transition-colors"
                  >
                    Załóż konto albo zaloguj się
                  </Link>
                  <Link
                    href="/przepisy"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)] transition-colors"
                  >
                    Przeglądaj kodeksy bez konta
                  </Link>
                </div>
                <p className="text-sm text-[var(--color-text-muted)] mt-5">
                  Treść przepisów i artykułów zostaje otwarta dla wszystkich — konto jest
                  potrzebne wyłącznie do wyszukiwania w całej bazie.
                </p>
              </div>
            )}
          </div>

          <div className="mt-16 grid sm:grid-cols-3 gap-4">
            {[
              {
                tytul: "Szuka po znaczeniu",
                tresc:
                  "Nie musisz trafić w słowo z ustawy. Baza rozumie opis sytuacji i znajduje przepisy, które go dotyczą.",
              },
              {
                tytul: "Cztery rodzaje źródeł naraz",
                tresc:
                  "Przepisy, orzecznictwo, komentarze i linie orzecznicze — w jednym zapytaniu, bez przełączania zakładek.",
              },
              {
                tytul: "Bez konta i bez opłat",
                tresc:
                  "Wyszukiwanie jest otwarte. Płatna jest dopiero analiza, która stosuje znalezione przepisy do Twojej sprawy.",
              },
            ].map((k) => (
              <div
                key={k.tytul}
                className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-5"
              >
                <p className="font-semibold mb-1.5">{k.tytul}</p>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{k.tresc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
