// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import Link from "next/link";

// Polski ekran błędu strony wyniku: zastępuje domyślny, angielski ekran Next.js
// przy nieoczekiwanym kształcie danych wyniku.
export default function BladStronyWyniku({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main-content" className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="text-2xl font-bold font-display mb-3">Nie udało się wyświetlić wyniku</h1>
      <p className="text-[var(--color-text-secondary)] leading-relaxed mb-8">
        Wynik analizy został zapisany, lecz jego wyświetlenie zakończyło się błędem. Można spróbować ponownie albo
        napisać na adres{" "}
        <a href="mailto:support@e-kancelaria.app" className="underline text-[var(--color-text-link)]">support@e-kancelaria.app</a>{" "}
        z numerem sprawy z adresu strony.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex px-5 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm"
        >
          Spróbuj ponownie
        </button>
        <Link href="/" className="inline-flex px-5 py-3 rounded-[var(--radius-button)] border border-[var(--color-border-default)] font-semibold text-sm">
          Wróć na stronę główną
        </Link>
      </div>
    </main>
  );
}
