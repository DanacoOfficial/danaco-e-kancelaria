// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { czyZalogowany } from "@/lib/sesja";
import { slowniki, nazwyAktow } from "@/lib/repozytorium-lex";
import UkladBazy, { ZaproszenieBazy, BladOdczytu } from "@/components/lex/UkladBazy";

export const metadata: Metadata = {
  title: "Słownik bazy Danaco LEX",
  description: "Wykazy stałych bazy Danaco LEX: rodzaje sądów, stany aktów, branże klauzul, dziedziny linii.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function StronaSlownika() {
  const zalogowany = await czyZalogowany();
  const s = zalogowany ? await slowniki() : null;
  const nazwy = s ? await nazwyAktow(s.kodeksy_komentarzy.map((k) => k.kodeks || "")) : new Map<string, string>();

  return (
    <UkladBazy
      sciezka={[
        { etykieta: "Start", adres: "/" },
        { etykieta: "Strefa przepisów", adres: "/przepisy" },
        { etykieta: "Słownik bazy" },
      ]}
      tytul="Słownik bazy Danaco LEX"
      podtytul="Wykazy pojęć, którymi baza opisuje swoje zbiory — każdy wpis prowadzi do treści, której dotyczy."
    >
      {!zalogowany ? (
        <ZaproszenieBazy sciezkaPowrotu="/slownik" co="Słownik bazy Danaco LEX" />
      ) : s === null ? (
        <BladOdczytu co="słowniki bazy" />
      ) : (
        <div className="space-y-12">
          <section>
            <h2 className="text-lg font-semibold mb-1">Rodzaje sądów i organów</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-4">
              Podział orzecznictwa według organu, który wydał rozstrzygnięcie.
            </p>
            <ul className="grid sm:grid-cols-2 gap-x-8 divide-y divide-[var(--color-border)] sm:divide-y-0">
              {s.sady.map((w) => (
                <li key={w.kod} className="py-2 flex justify-between gap-4">
                  <Link
                    href={`/repozytorium/orzecznictwo?sad_typ=${encodeURIComponent(w.kod)}`}
                    className="hover:text-[var(--color-brand-gold)]"
                  >
                    {w.nazwa}
                  </Link>
                  <span className="text-sm text-[var(--color-text-muted)] shrink-0">
                    {w.n.toLocaleString("pl-PL")}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-1">Stany aktów prawnych</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-4">
              Oznaczenie mocy obowiązującej aktu w repozytorium.
            </p>
            <ul className="grid sm:grid-cols-2 gap-x-8">
              {s.statusy_aktow.map((w) => (
                <li key={w.kod} className="py-2">
                  <span className="font-mono text-xs text-[var(--color-brand-gold)] mr-2">{w.kod}</span>
                  {w.nazwa}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-1">Dziedziny linii orzeczniczych</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-4">
              Podział opracowań poglądów sądów według gałęzi prawa.
            </p>
            <ul className="grid sm:grid-cols-2 gap-x-8">
              {s.dziedziny_linii.map((w) => (
                <li key={String(w.dziedzina)} className="py-2 flex justify-between gap-4">
                  {w.dziedzina ? (
                    <Link
                      href={`/linie?dziedzina=${encodeURIComponent(w.dziedzina)}`}
                      className="hover:text-[var(--color-brand-gold)]"
                    >
                      {w.dziedzina}
                    </Link>
                  ) : (
                    <span className="text-[var(--color-text-muted)]">Bez przypisanej dziedziny</span>
                  )}
                  <span className="text-sm text-[var(--color-text-muted)] shrink-0">{w.n}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-1">Branże klauzul niedozwolonych</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-4">
              Podział rejestru postanowień wzorców umów według rynku, na którym je stosowano.
            </p>
            <ul className="grid sm:grid-cols-2 gap-x-8">
              {s.branze_klauzul.map((w) => (
                <li key={String(w.branza)} className="py-2 flex justify-between gap-4">
                  {w.branza ? (
                    <Link
                      href={`/klauzule?branza=${encodeURIComponent(w.branza)}`}
                      className="hover:text-[var(--color-brand-gold)]"
                    >
                      {w.branza}
                    </Link>
                  ) : (
                    <span className="text-[var(--color-text-muted)]">Bez przypisanej branży</span>
                  )}
                  <span className="text-sm text-[var(--color-text-muted)] shrink-0">{w.n}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-1">Akty objęte komentarzami</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-4">
              Ustawy i kodeksy, do których baza ma opracowania doktryny.
            </p>
            <ul className="grid sm:grid-cols-2 gap-x-8">
              {s.kodeksy_komentarzy.map((w) => (
                <li key={String(w.kodeks)} className="py-2 flex justify-between gap-4">
                  <Link
                    href={`/komentarze?kodeks=${encodeURIComponent(w.kodeks || "")}`}
                    className="hover:text-[var(--color-brand-gold)]"
                  >
                    {nazwy.get(w.kodeks || "") || w.kodeks}
                  </Link>
                  <span className="text-sm text-[var(--color-text-muted)] shrink-0">{w.n}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </UkladBazy>
  );
}
