// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

// Polski ekran błędu dla całej witryny: zastępuje domyślny, angielski ekran Next.js
// („This page couldn't load”). Strefy z własnym ekranem (wynik, przepisy) mają pierwszeństwo.
export default function BladStrony({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="mx-auto max-w-xl px-6 pt-32 pb-24 text-center">
        <h1 className="text-2xl font-bold font-display mb-3">Nie udało się wyświetlić tej strony</h1>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-8">
          Wystąpił chwilowy błąd. Spróbuj ponownie za chwilę. Jeśli błąd się powtarza, napisz na adres{" "}
          <a href="mailto:support@e-kancelaria.app" className="underline text-[var(--color-text-link)]">support@e-kancelaria.app</a>.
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
      <Footer />
    </>
  );
}
