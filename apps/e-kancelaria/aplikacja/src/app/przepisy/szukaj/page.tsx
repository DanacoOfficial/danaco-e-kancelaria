// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { Database, ArrowLeft, Search } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Wyszukiwarka from "./Wyszukiwarka";
import { czyZalogowany } from "@/lib/sesja";
import { adresStrefy } from "@/lib/strefa-klienta";

// Strona żyje z interakcji, a wyniki zależą od zapytania — nie ma czego
// indeksować, a robots.txt i tak wyłącza tę ścieżkę.
export const metadata: Metadata = {
  title: "Wyszukiwarka prawa Danaco LEX",
  description:
    "Przeszukaj bazę Danaco LEX: 2,8 mln orzeczeń, 1,9 mln artykułów aktów prawnych, komentarze i linie orzecznicze. Wyszukiwanie po słowach i po znaczeniu.",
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

  // Fraza musi przezyc logowanie: wchodzi do sciezki powrotu, a ta idzie i do
  // rejestracji, i do logowania. Sama fraza jest kodowana osobno, inaczej znak
  // „&" w zapytaniu urwalby ja przy odczycie po powrocie.
  const sciezkaPowrotu = zapytanie
    ? `/przepisy/szukaj?q=${encodeURIComponent(zapytanie)}`
    : "/przepisy/szukaj";
  const powrot = encodeURIComponent(sciezkaPowrotu);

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
                2,8 mln orzeczeń · 1,9 mln artykułów · komentarze i linie orzecznicze
              </p>
            </div>
          </div>

          <div className="mt-8">
            {zalogowany ? (
              <Wyszukiwarka zapytaniePoczatkowe={zapytanie} />
            ) : (
              /* Baza jest bezplatna, ale po zalozeniu konta. Zaproszenie zamiast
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
                  adres e-mail, na który przyjdzie odsyłacz.
                </p>

                {zapytanie && (
                  <div className="mx-auto max-w-xl mb-6 flex items-start gap-2 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-brand-50)] px-4 py-3 text-left">
                    <Search size={15} className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
                    <p className="text-sm text-[var(--color-text-secondary)]">
                      Twoje zapytanie{" "}
                      <span className="font-semibold text-[var(--color-text-primary)]">
                        „{zapytanie}”
                      </span>{" "}
                      jest zapamiętane. Po założeniu konta albo zalogowaniu wrócisz prosto do
                      wyników dla tej frazy — nie musisz wpisywać jej drugi raz.
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap justify-center gap-3">
                  <Link
                    href={adresStrefy(`/rejestracja?powrot=${powrot}`)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm hover:bg-[var(--color-brand-primary-hover)] transition-colors"
                  >
                    Załóż bezpłatne konto
                  </Link>
                  <Link
                    href={adresStrefy(`/zaloguj?powrot=${powrot}`)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)] transition-colors"
                  >
                    Mam już konto — zaloguj mnie
                  </Link>
                </div>
                <p className="text-sm text-[var(--color-text-muted)] mt-5">
                  Treść przepisów i artykułów zostaje otwarta dla wszystkich —{" "}
                  <Link href="/przepisy" className="text-[var(--color-text-link)] underline">
                    kodeksy przejrzysz bez konta
                  </Link>
                  . Konto jest potrzebne wyłącznie do wyszukiwania w całej bazie.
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
                tytul: "Bez opłat, po założeniu konta",
                tresc:
                  "Wyszukiwanie nic nie kosztuje — konto zakładasz samym adresem e-mail. Płatna jest dopiero analiza, która stosuje znalezione przepisy do Twojej sprawy.",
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
