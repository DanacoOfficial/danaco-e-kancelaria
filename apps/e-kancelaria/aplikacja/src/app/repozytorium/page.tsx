// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { Search, Library } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { czyZalogowany } from "@/lib/sesja";
import { KATALOG_AKTOW, segmentJednostki, jednostkaCzytelnie } from "@/data/przepisy";
import { szukajJednostek, kluczDoSegmentu, type TrafienieJednostki } from "./przepisy-proxy";
import ZaproszenieKonta from "./ZaproszenieKonta";

export const metadata: Metadata = {
  title: "Repozytorium bazy Danaco LEX",
  description:
    "Przeglądanie pełnego zbioru aktów prawnych bazy Danaco LEX — poza listą stron wpuszczonych do wyszukiwarek.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

// Trasa /szukaj API bazy nie przyjmuje przesunięcia dla zakresu „przepisy”
// (stronicowanie po polu `od` obsługuje wyłącznie orzecznictwo), a górny limit
// jednego zapytania to 50. To GRANICA TECHNICZNA API bazy DanacoLex
// (`MAKS_LIMIT` w lex_narzedzie, `liczba(dane, "limit", ..., hi=50)` w api_lex_v2.py),
// nie limit biznesowy witryny: wyższa wartość kończy się odmową bazy.
// Stronicujemy więc wewnątrz tych 50 trafień i mówimy o tym wprost.
const NA_STRONE = 10;
const MAKS_TRAFIEN = 50;
const MAKS_ZNAKOW_FRAZY = 300;

interface Props {
  searchParams: Promise<{ q?: string; s?: string }>;
}

export default async function StronaRepozytorium({ searchParams }: Props) {
  const { q, s } = await searchParams;
  const surowaFraza = (q || "").trim();
  const frazaZaDluga = surowaFraza.length > MAKS_ZNAKOW_FRAZY;
  const fraza = frazaZaDluga ? "" : surowaFraza;
  const strona = Math.max(1, Math.min(Math.ceil(MAKS_TRAFIEN / NA_STRONE), Number(s) || 1));
  const zalogowany = await czyZalogowany();

  const sciezkaPowrotu = fraza
    ? `/repozytorium?q=${encodeURIComponent(fraza)}`
    : "/repozytorium";

  let trafienia: TrafienieJednostki[] | null = null;
  let bladOdczytu = false;
  if (zalogowany && fraza.length >= 3) {
    trafienia = await szukajJednostek(fraza, MAKS_TRAFIEN);
    bladOdczytu = trafienia === null;
  }

  const wszystkie = trafienia ?? [];
  const okno = wszystkie.slice((strona - 1) * NA_STRONE, strona * NA_STRONE);
  const stron = Math.max(1, Math.ceil(wszystkie.length / NA_STRONE));

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-20">
        <div className="mx-auto max-w-4xl px-6">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            <Link href="/" className="hover:underline">Start</Link> ·{" "}
            <Link href="/przepisy" className="hover:underline">Strefa przepisów</Link> · Repozytorium bazy
          </nav>

          <div className="flex items-start gap-3 mb-2">
            <div className="hidden sm:inline-flex w-11 h-11 rounded-full bg-[var(--color-brand-50)] items-center justify-center shrink-0">
              <Library size={20} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold font-display leading-tight">
                Repozytorium bazy Danaco LEX
              </h1>
              <p className="text-[var(--color-text-secondary)] mt-1.5">
                Pełny zbiór aktów prawnych bazy — czytany na żywo, bez listy wybranych
                artykułów. Strony repozytorium są poza indeksem wyszukiwarek.
              </p>
            </div>
          </div>

          <div className="mt-8">
            {!zalogowany ? (
              <ZaproszenieKonta sciezkaPowrotu={sciezkaPowrotu} />
            ) : (
              <>
                {/* Wejścia do pozostałych zbiorów bazy. Bez nich komentarze,
                    linie orzecznicze i klauzule były osiągalne wyłącznie przez
                    kartę wyniku — z poziomu adresu nie prowadziło do nich nic. */}
                <section className="mb-10">
                  <h2 className="text-lg font-semibold mb-3">Zbiory bazy</h2>
                  <ul className="grid sm:grid-cols-2 gap-3">
                    {[
                      { adres: "/repozytorium/drzewo", nazwa: "Drzewo aktów prawnych", opis: "Publikator → rocznik → akt, cała zawartość bazy." },
                      { adres: "/repozytorium/orzecznictwo", nazwa: "Orzecznictwo", opis: "Dziedzina prawa → rodzaj sądu → sąd." },
                      { adres: "/komentarze", nazwa: "Komentarze", opis: "Opracowania doktryny przy jednostkach redakcyjnych." },
                      { adres: "/linie", nazwa: "Linie orzecznicze", opis: "Poglądy sądów zebrane w jednym zagadnieniu." },
                      { adres: "/klauzule", nazwa: "Klauzule niedozwolone", opis: "Rejestr postanowień wzorców umów." },
                      { adres: "/zagadnienia", nazwa: "Zagadnienia prawne", opis: "Wejście od strony dziedziny prawa." },
                      { adres: "/slownik", nazwa: "Słownik bazy", opis: "Rodzaje sądów, stany aktów, branże, dziedziny." },
                    ].map((w) => (
                      <li key={w.adres}>
                        <Link
                          href={w.adres}
                          className="block h-full rounded-2xl border border-[var(--color-border)] p-4 hover:border-[var(--color-brand-gold)] transition-colors"
                        >
                          <span className="block font-medium">{w.nazwa}</span>
                          <span className="block text-sm text-[var(--color-text-secondary)] mt-1">
                            {w.opis}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>

                <form action="/repozytorium" method="get" role="search" className="mb-8">
                  <label htmlFor="q" className="block text-sm font-medium mb-2">
                    Szukaj jednostki redakcyjnej w całej bazie aktów
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="q"
                      name="q"
                      type="search"
                      defaultValue={fraza}
                      minLength={3}
                      maxLength={MAKS_ZNAKOW_FRAZY}
                      placeholder="np. kapitał zakładowy spółki z ograniczoną odpowiedzialnością"
                      className="flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-3"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-brand-primary)] text-white px-5 py-3 font-medium"
                    >
                      <Search size={16} aria-hidden="true" /> Szukaj
                    </button>
                  </div>
                </form>

                {fraza.length > 0 && fraza.length < 3 && (
                  <p className="text-sm text-[var(--color-text-muted)] mb-8">
                    Zapytanie musi mieć co najmniej trzy znaki.
                  </p>
                )}

                {frazaZaDluga && (
                  <p className="text-sm text-[var(--color-text-muted)] mb-8">
                    Zapytanie jest zbyt długie (najwyżej {MAKS_ZNAKOW_FRAZY} znaków). Skróć je.
                  </p>
                )}

                {bladOdczytu && (
                  <p className="rounded-xl border border-[var(--color-border)] p-4 text-sm mb-8">
                    Baza nie odpowiedziała na to zapytanie. Spróbuj ponownie za chwilę —
                    treści nie pokazujemy w wersji niepełnej.
                  </p>
                )}

                {trafienia !== null && wszystkie.length === 0 && (
                  <p className="rounded-xl border border-[var(--color-border)] p-4 text-sm mb-8">
                    Brak jednostek redakcyjnych odpowiadających zapytaniu „{fraza}”.
                  </p>
                )}

                {okno.length > 0 && (
                  <section className="mb-10">
                    <h2 className="text-lg font-semibold mb-1">
                      Jednostki redakcyjne — {wszystkie.length}{" "}
                      {wszystkie.length >= MAKS_TRAFIEN ? "najtrafniejszych" : "znalezionych"}
                    </h2>
                    <p className="text-xs text-[var(--color-text-muted)] mb-4">
                      Jedno zapytanie do bazy zwraca najwyżej {MAKS_TRAFIEN} jednostek.
                      Zawężenie frazy daje trafniejszy zbiór niż przewijanie dalej.
                    </p>
                    <ul className="divide-y divide-[var(--color-border)]">
                      {okno.map((t) => (
                        <li key={`${t.aktSkrot}|${t.numerKanon || t.numer}`} className="py-4">
                          <Link
                            href={`/repozytorium/akt/${encodeURIComponent(kluczDoSegmentu(t.aktSkrot))}/${segmentJednostki(t.numer, t.numerKanon)}`}
                            className="font-medium hover:text-[var(--color-brand-gold)] transition-colors"
                          >
                            Art. {jednostkaCzytelnie(t.numer, t.numerKanon)}
                            {t.tytul ? ` — ${t.tytul}` : ""}
                          </Link>
                          <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                            {t.aktNazwa || t.aktSkrot}
                            {t.publikator ? ` · ${t.publikator}` : ""}
                          </p>
                          <Link
                            href={`/repozytorium/akt/${encodeURIComponent(kluczDoSegmentu(t.aktSkrot))}`}
                            className="text-xs text-[var(--color-text-muted)] hover:underline"
                          >
                            Przejdź do aktu
                          </Link>
                        </li>
                      ))}
                    </ul>

                    {stron > 1 && (
                      <nav aria-label="Strony wyników" className="flex gap-3 mt-6 text-sm">
                        {strona > 1 && (
                          <Link
                            href={`/repozytorium?q=${encodeURIComponent(fraza)}&s=${strona - 1}`}
                            className="hover:underline"
                          >
                            ← Poprzednie
                          </Link>
                        )}
                        <span className="text-[var(--color-text-muted)]">
                          Strona {strona} z {stron}
                        </span>
                        {strona < stron && (
                          <Link
                            href={`/repozytorium?q=${encodeURIComponent(fraza)}&s=${strona + 1}`}
                            className="hover:underline"
                          >
                            Następne →
                          </Link>
                        )}
                      </nav>
                    )}
                  </section>
                )}

                <section>
                  <h2 className="text-lg font-semibold mb-3">Akty z bezpośrednim wejściem</h2>
                  <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                    Repozytorium sięga po każdy akt bazy — poniższe kodeksy i ustawy mają
                    wejście z nazwy, reszta zbioru jest dostępna przez wyszukiwanie powyżej.
                  </p>
                  <ul className="grid sm:grid-cols-2 gap-x-6 divide-y divide-[var(--color-border)] sm:divide-y-0">
                    {KATALOG_AKTOW.map((w) => (
                      <li key={w.skrot} className="py-2">
                        <Link
                          href={`/repozytorium/akt/${encodeURIComponent(kluczDoSegmentu(w.kluczBazy))}`}
                          className="hover:text-[var(--color-brand-gold)] transition-colors"
                        >
                          <span className="font-mono text-xs text-[var(--color-brand-gold)] mr-2">
                            {w.skrot}
                          </span>
                          {w.nazwa}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              </>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
