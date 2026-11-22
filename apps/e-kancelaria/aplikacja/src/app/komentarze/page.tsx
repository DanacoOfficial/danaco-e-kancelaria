// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { czyZalogowany } from "@/lib/sesja";
import { wykazKomentarzy, nazwyAktow } from "@/lib/repozytorium-lex";
import UkladBazy, { ZaproszenieBazy, BladOdczytu, Stronicowanie } from "@/components/lex/UkladBazy";

export const metadata: Metadata = {
  title: "Komentarze do przepisów — baza Danaco LEX",
  description: "Wykaz komentarzy do jednostek redakcyjnych z bazy Danaco LEX.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ q?: string; kodeks?: string; strona?: string }>;
}

export default async function StronaKomentarzy({ searchParams }: Props) {
  const { q, kodeks, strona: s } = await searchParams;
  const fraza = (q || "").slice(0, 200).trim();
  const wybranyKodeks = (kodeks || "").slice(0, 40).trim();
  const strona = Math.max(1, Number(s) || 1);

  const p = new URLSearchParams();
  if (fraza) p.set("q", fraza);
  if (wybranyKodeks) p.set("kodeks", wybranyKodeks);
  const adresBazowy = p.toString() ? `/komentarze?${p}` : "/komentarze";

  const zalogowany = await czyZalogowany();
  const wykaz = zalogowany
    ? await wykazKomentarzy({ q: fraza, kodeks: wybranyKodeks, strona })
    : null;

  const skroty = [
    ...(wykaz?.komentarze ?? []).map((k) => k.kodeks),
    ...(wykaz?.kodeksy ?? []).map((k) => k.kodeks),
  ];
  const nazwy = zalogowany && wykaz ? await nazwyAktow(skroty) : new Map<string, string>();

  return (
    <UkladBazy
      sciezka={[
        { etykieta: "Start", adres: "/" },
        { etykieta: "Strefa przepisów", adres: "/przepisy" },
        { etykieta: "Komentarze" },
      ]}
      tytul="Komentarze do przepisów"
      podtytul="Opracowania doktryny przypisane do jednostek redakcyjnych aktów prawnych."
    >
      {!zalogowany ? (
        <ZaproszenieBazy sciezkaPowrotu={adresBazowy} co="Komentarze bazy Danaco LEX" />
      ) : wykaz === null ? (
        <BladOdczytu co="wykaz komentarzy" />
      ) : (
        <>
          <form action="/komentarze" method="get" role="search" className="mb-8">
            <label htmlFor="q" className="block text-sm font-medium mb-2">
              Szukaj w treści komentarzy
            </label>
            <div className="flex gap-2">
              <input
                id="q"
                name="q"
                type="search"
                defaultValue={fraza}
                maxLength={200}
                placeholder="np. przedawnienie roszczenia o zachowek"
                className="flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-3"
              />
              <button
                type="submit"
                className="rounded-xl bg-[var(--color-brand-primary)] text-white px-5 py-3 font-medium"
              >
                Szukaj
              </button>
            </div>
          </form>

          {(wykaz.kodeksy ?? []).length > 0 && (
            <section className="mb-8">
              <h2 className="text-sm font-semibold mb-3">Akty z komentarzami</h2>
              <ul className="flex flex-wrap gap-2">
                <li>
                  <Link
                    href="/komentarze"
                    className={`inline-block rounded-full border px-3 py-1.5 text-xs ${
                      wybranyKodeks
                        ? "border-[var(--color-border)]"
                        : "border-[var(--color-brand-primary)] bg-[var(--color-brand-50)]"
                    }`}
                  >
                    Wszystkie ({wykaz.razem})
                  </Link>
                </li>
                {(wykaz.kodeksy ?? []).map((k) => (
                  <li key={k.kodeks}>
                    <Link
                      href={`/komentarze?kodeks=${encodeURIComponent(k.kodeks)}`}
                      className={`inline-block rounded-full border px-3 py-1.5 text-xs ${
                        wybranyKodeks === k.kodeks
                          ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-50)]"
                          : "border-[var(--color-border)]"
                      }`}
                    >
                      {nazwy.get(k.kodeks) || k.kodeks} ({k.n})
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="text-lg font-semibold mb-4">
              {wykaz.razem.toLocaleString("pl-PL")} komentarzy w wykazie
            </h2>
            {wykaz.komentarze.length === 0 ? (
              <p className="rounded-xl border border-[var(--color-border)] p-4 text-sm">
                Brak komentarzy odpowiadających zapytaniu.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {wykaz.komentarze.map((k) => (
                  <li key={k.id} className="py-4">
                    <Link
                      href={`/komentarze/${k.id}`}
                      className="font-medium hover:text-[var(--color-brand-gold)] transition-colors"
                    >
                      {nazwy.get(k.kodeks) || k.kodeks}
                      {k.numer_artykulu ? ` — art. ${k.numer_artykulu}` : ""}
                    </Link>
                    {k.tytul_artykulu ? (
                      <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                        {k.tytul_artykulu}
                      </p>
                    ) : null}
                    <p className="text-xs text-[var(--color-text-muted)] mt-1">
                      {[k.autor, k.publikacja, k.wydawnictwo, k.rok_wydania]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <Stronicowanie
              adresBazowy={adresBazowy}
              strona={wykaz.strona}
              razem={wykaz.razem}
              naStrone={wykaz.na_strone}
            />
          </section>
        </>
      )}
    </UkladBazy>
  );
}
