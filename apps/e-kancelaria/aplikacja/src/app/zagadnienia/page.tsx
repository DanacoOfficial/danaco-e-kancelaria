// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { czyZalogowany } from "@/lib/sesja";
import { drzewoOrzecznictwa, wykazLinii } from "@/lib/repozytorium-lex";
import UkladBazy, { ZaproszenieBazy, BladOdczytu } from "@/components/lex/UkladBazy";

export const metadata: Metadata = {
  title: "Zagadnienia prawne — baza Danaco LEX",
  description: "Wejście do bazy Danaco LEX od strony dziedziny prawa: orzecznictwo, linie orzecznicze, opracowania.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const BEZ_DZIEDZINY = "Bez przypisanej dziedziny";

interface Props {
  searchParams: Promise<{ dziedzina?: string }>;
}

export default async function StronaZagadnien({ searchParams }: Props) {
  const { dziedzina } = await searchParams;
  const wybrana = (dziedzina || "").slice(0, 40).trim();
  const adresBazowy = wybrana ? `/zagadnienia?dziedzina=${encodeURIComponent(wybrana)}` : "/zagadnienia";

  const zalogowany = await czyZalogowany();
  const drzewo = zalogowany ? await drzewoOrzecznictwa() : null;
  // Linie orzecznicze wybranej dziedziny — zagadnienie po zagadnieniu, tak jak
  // opisała je baza. Bez dziedziny pokazujemy sam podział, żeby nie mieszać
  // 1 115 linii w jedną listę.
  const linie = zalogowany && wybrana && wybrana !== BEZ_DZIEDZINY
    ? await wykazLinii({ dziedzina: wybrana, strona: 1 })
    : null;

  const dziedzinyLinii = new Set((linie?.dziedziny ?? []).map((d) => d.dziedzina || ""));

  return (
    <UkladBazy
      sciezka={[
        { etykieta: "Start", adres: "/" },
        { etykieta: "Strefa przepisów", adres: "/przepisy" },
        { etykieta: "Zagadnienia" },
      ]}
      tytul="Zagadnienia prawne"
      podtytul="Wejście do bazy od strony dziedziny prawa — orzecznictwo, linie orzecznicze i opracowania w jednym miejscu."
    >
      {!zalogowany ? (
        <ZaproszenieBazy sciezkaPowrotu={adresBazowy} co="Zagadnienia bazy Danaco LEX" />
      ) : drzewo === null ? (
        <BladOdczytu co="podział orzecznictwa na dziedziny" />
      ) : (
        <>
          <section className="mb-12">
            <h2 className="text-lg font-semibold mb-1">Dziedziny prawa</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-4">
              Liczby dotyczą orzeczeń w bazie —{" "}
              {(drzewo.orzeczen_lacznie ?? 0).toLocaleString("pl-PL")} łącznie. Gałąź
              „{BEZ_DZIEDZINY}” pokazuje stan danych wprost: tym orzeczeniom baza nie
              przypisała jeszcze dziedziny.
            </p>
            <ul className="grid sm:grid-cols-2 gap-x-8 divide-y divide-[var(--color-border)] sm:divide-y-0">
              {drzewo.galezie.map((g) => (
                <li key={g.nazwa} className="py-2 flex justify-between gap-4">
                  <Link
                    href={`/zagadnienia?dziedzina=${encodeURIComponent(g.nazwa)}`}
                    className={`hover:text-[var(--color-brand-gold)] ${
                      wybrana === g.nazwa ? "font-semibold text-[var(--color-brand-gold)]" : ""
                    }`}
                  >
                    {g.nazwa}
                  </Link>
                  <span className="text-sm text-[var(--color-text-muted)] shrink-0">
                    {(g.orzeczen ?? 0).toLocaleString("pl-PL")}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {wybrana && (
            <section>
              <h2 className="text-lg font-semibold mb-4">Dziedzina: {wybrana}</h2>
              <ul className="flex flex-wrap gap-3 text-sm mb-8">
                <li>
                  <Link
                    href={`/repozytorium/orzecznictwo?dziedzina=${encodeURIComponent(wybrana)}`}
                    className="inline-block rounded-xl border border-[var(--color-border)] px-4 py-2 hover:border-[var(--color-brand-primary)]"
                  >
                    Orzecznictwo tej dziedziny według sądów
                  </Link>
                </li>
                {dziedzinyLinii.has(wybrana) && (
                  <li>
                    <Link
                      href={`/linie?dziedzina=${encodeURIComponent(wybrana)}`}
                      className="inline-block rounded-xl border border-[var(--color-border)] px-4 py-2 hover:border-[var(--color-brand-primary)]"
                    >
                      Linie orzecznicze tej dziedziny
                    </Link>
                  </li>
                )}
                <li>
                  <Link
                    href={`/przepisy/szukaj?q=${encodeURIComponent(wybrana)}`}
                    className="inline-block rounded-xl border border-[var(--color-border)] px-4 py-2 hover:border-[var(--color-brand-primary)]"
                  >
                    Szukaj w całej bazie
                  </Link>
                </li>
              </ul>

              {linie && linie.linie.length > 0 ? (
                <>
                  <h3 className="text-base font-semibold mb-3">
                    Zagadnienia opracowane w liniach orzeczniczych — {linie.razem}
                  </h3>
                  <ul className="divide-y divide-[var(--color-border)]">
                    {linie.linie.map((l) => (
                      <li key={l.id} className="py-3">
                        <Link href={`/linie/${l.id}`} className="hover:text-[var(--color-brand-gold)]">
                          {l.tytul}
                        </Link>
                        <p className="text-xs text-[var(--color-text-muted)] mt-1">
                          {[l.rok, l.liczba_cytowanych ? `${l.liczba_cytowanych} orzeczeń` : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </li>
                    ))}
                  </ul>
                  {linie.razem > linie.na_strone && (
                    <p className="mt-4 text-sm">
                      <Link
                        href={`/linie?dziedzina=${encodeURIComponent(wybrana)}`}
                        className="hover:underline"
                      >
                        Pokaż wszystkie {linie.razem} linii tej dziedziny →
                      </Link>
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-[var(--color-text-muted)]">
                  Baza nie ma opracowanych linii orzeczniczych w tej dziedzinie. Orzeczenia
                  są dostępne przez podział według sądów.
                </p>
              )}
            </section>
          )}
        </>
      )}
    </UkladBazy>
  );
}
