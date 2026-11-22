// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

// Polski ekran błędu strefy przepisów. Strona artykułu celowo kończy się błędem serwera, gdy baza
// Danaco LEX nie odpowiada i nie ma zapisanej kopii brzmienia (adres nie może wypaść z indeksu jako 404).
// Czytelnik dostaje wtedy możliwość ponowienia i drogę do spisu przepisów zamiast domyślnego ekranu Next.js.
export default function BladStrefyPrzepisow({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="mx-auto max-w-xl px-6 pt-32 pb-24 text-center">
        <h1 className="text-2xl font-bold font-display mb-3">Baza przepisów chwilowo nie odpowiada</h1>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-8">
          Nie udało się wyświetlić tej strony strefy przepisów, najczęściej z powodu braku odpowiedzi bazy Danaco LEX.
          Treści w wersji niepełnej nie pokazujemy — spróbuj ponownie za chwilę albo wróć do spisu przepisów.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex px-5 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm"
          >
            Spróbuj ponownie
          </button>
          <Link href="/przepisy" className="inline-flex px-5 py-3 rounded-[var(--radius-button)] border border-[var(--color-border-default)] font-semibold text-sm">
            Spis przepisów
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
