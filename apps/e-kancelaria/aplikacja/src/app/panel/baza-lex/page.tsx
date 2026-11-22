// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { Library, Scale, BookOpen } from "lucide-react";
import UkladPanelu, { sesjaPanelu } from "@/components/konto/UkladPanelu";
import Wyszukiwarka from "@/app/przepisy/szukaj/Wyszukiwarka";

export const metadata: Metadata = {
  title: "DanacoLex",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * Baza Danaco LEX w interfejsie konta: repozytorium aktów i orzecznictwa (bez opłat) oraz wyszukiwarka
 * z asystentem AI (limit tygodniowy planu, zapytania jednorazowe i kredyty).
 */
export default async function StronaBazyLex({ searchParams }: { searchParams?: Promise<{ q?: string }> }) {
  await sesjaPanelu("/panel/baza-lex");
  const { q } = (await searchParams) ?? {};
  return (
    <UkladPanelu
      aktywna="baza-lex"
      tytul="DanacoLex"
      opis="Repozytorium aktów prawnych i orzecznictwa jest bezpłatne w ramach każdego konta. Limity dotyczą wyłącznie wyszukiwarki z asystentem. Przepis, orzeczenie albo komentarz zapiszesz w swojej przestrzeni jako notatkę albo dokument PDF."
    >
      <div data-czat-omija>
      <div className="grid sm:grid-cols-3 gap-3 mb-8">
        <form action="/repozytorium" method="get" role="search" className="sm:col-span-2 flex flex-wrap gap-2">
          <label htmlFor="repo-fraza" className="sr-only">Szukaj aktu albo przepisu w repozytorium</label>
          <input id="repo-fraza" name="q" minLength={3} maxLength={300} placeholder="Repozytorium: nazwa aktu, przepis, słowo kluczowe"
            className="flex-1 min-w-[12rem] rounded-[var(--radius-button)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-2.5 text-sm" />
          <button type="submit" className="inline-flex items-center gap-2 rounded-[var(--radius-button)] border border-[var(--color-brand-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--color-brand-primary)]">
            <Library size={15} aria-hidden="true" /> Szukaj w repozytorium
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Link href="/repozytorium/drzewo" className="inline-flex items-center gap-1 underline text-[var(--color-text-link)]"><BookOpen size={14} aria-hidden="true" />Akty prawne</Link>
          <Link href="/repozytorium/orzecznictwo" className="inline-flex items-center gap-1 underline text-[var(--color-text-link)]"><Scale size={14} aria-hidden="true" />Orzecznictwo</Link>
        </div>
      </div>
      <Wyszukiwarka zapytaniePoczatkowe={(q || "").slice(0, 300)} />
      </div>
    </UkladPanelu>
  );
}
