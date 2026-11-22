// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { czyZalogowany } from "@/lib/sesja";
import { wykazLinii } from "@/lib/repozytorium-lex";
import UkladBazy, { ZaproszenieBazy, BladOdczytu, Stronicowanie } from "@/components/lex/UkladBazy";

export const metadata: Metadata = {
  title: "Linie orzecznicze — baza Danaco LEX",
  description: "Wykaz linii orzeczniczych z bazy Danaco LEX, w podziale na dziedziny prawa.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ q?: string; dziedzina?: string; strona?: string }>;
}

export default async function StronaLinii({ searchParams }: Props) {
  const { q, dziedzina, strona: s } = await searchParams;
  const fraza = (q || "").slice(0, 200).trim();
  const wybranaDziedzina = (dziedzina || "").slice(0, 40).trim();
  const strona = Math.max(1, Number(s) || 1);

  const p = new URLSearchParams();
  if (fraza) p.set("q", fraza);
  if (wybranaDziedzina) p.set("dziedzina", wybranaDziedzina);
  const adresBazowy = p.toString() ? `/linie?${p}` : "/linie";

  const zalogowany = await czyZalogowany();
  const wykaz = zalogowany
    ? await wykazLinii({ q: fraza, dziedzina: wybranaDziedzina, strona })
    : null;

  return (
    <UkladBazy
      sciezka={[
        { etykieta: "Start", adres: "/" },
        { etykieta: "Strefa przepisów", adres: "/przepisy" },
        { etykieta: "Linie orzecznicze" },
      ]}
      tytul="Linie orzecznicze"
      podtytul="Zestawienia poglądów sądów w jednym zagadnieniu, z wykazem orzeczeń, na których stoją."
    >
      {!zalogowany ? (
        <ZaproszenieBazy sciezkaPowrotu={adresBazowy} co="Linie orzecznicze bazy Danaco LEX" />
      ) : wykaz === null ? (
        <BladOdczytu co="wykaz linii orzeczniczych" />
      ) : (
        <>
          <form action="/linie" method="get" role="search" className="mb-8">
            <label htmlFor="q" className="block text-sm font-medium mb-2">
              Szukaj w liniach orzeczniczych
            </label>
            <div className="flex gap-2">
              <input
                id="q"
                name="q"
                type="search"
                defaultValue={fraza}
                maxLength={200}
                placeholder="np. dowód z opinii biegłego"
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

          {(wykaz.dziedziny ?? []).length > 0 && (
            <section className="mb-8">
              <h2 className="text-sm font-semibold mb-3">Dziedziny prawa</h2>
              <ul className="flex flex-wrap gap-2">
                <li>
                  <Link
                    href="/linie"
                    className={`inline-block rounded-full border px-3 py-1.5 text-xs ${
                      wybranaDziedzina
                        ? "border-[var(--color-border)]"
                        : "border-[var(--color-brand-primary)] bg-[var(--color-brand-50)]"
                    }`}
                  >
                    Wszystkie ({wykaz.razem})
                  </Link>
                </li>
                {(wykaz.dziedziny ?? [])
                  .filter((d) => d.dziedzina)
                  .map((d) => (
                    <li key={d.dziedzina as string}>
                      <Link
                        href={`/linie?dziedzina=${encodeURIComponent(d.dziedzina as string)}`}
                        className={`inline-block rounded-full border px-3 py-1.5 text-xs ${
                          wybranaDziedzina === d.dziedzina
                            ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-50)]"
                            : "border-[var(--color-border)]"
                        }`}
                      >
                        {d.dziedzina} ({d.n})
                      </Link>
                    </li>
                  ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="text-lg font-semibold mb-4">
              {wykaz.razem.toLocaleString("pl-PL")} linii w wykazie
            </h2>
            {wykaz.linie.length === 0 ? (
              <p className="rounded-xl border border-[var(--color-border)] p-4 text-sm">
                Brak linii orzeczniczych odpowiadających zapytaniu.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {wykaz.linie.map((l) => (
                  <li key={l.id} className="py-4">
                    <Link
                      href={`/linie/${l.id}`}
                      className="font-medium hover:text-[var(--color-brand-gold)] transition-colors"
                    >
                      {l.tytul}
                    </Link>
                    <p className="text-xs text-[var(--color-text-muted)] mt-1">
                      {[
                        l.dziedzina,
                        l.rok,
                        l.liczba_pogladow ? `${l.liczba_pogladow} poglądów` : null,
                        l.liczba_cytowanych ? `${l.liczba_cytowanych} orzeczeń` : null,
                      ]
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
