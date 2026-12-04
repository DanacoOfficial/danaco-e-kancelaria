// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { czyZalogowany } from "@/lib/sesja";
import { wykazKlauzul } from "@/lib/repozytorium-lex";
import UkladBazy, { ZaproszenieBazy, BladOdczytu, Stronicowanie } from "@/components/lex/UkladBazy";

export const metadata: Metadata = {
  title: "Klauzule niedozwolone — baza Danaco LEX",
  description: "Rejestr klauzul niedozwolonych z bazy Danaco LEX, w podziale na branże.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ q?: string; branza?: string; strona?: string }>;
}

export default async function StronaKlauzul({ searchParams }: Props) {
  const { q, branza, strona: s } = await searchParams;
  const fraza = (q || "").slice(0, 200).trim();
  const wybranaBranza = (branza || "").slice(0, 60).trim();
  const strona = Math.max(1, Number(s) || 1);

  const p = new URLSearchParams();
  if (fraza) p.set("q", fraza);
  if (wybranaBranza) p.set("branza", wybranaBranza);
  const adresBazowy = p.toString() ? `/klauzule?${p}` : "/klauzule";

  const zalogowany = await czyZalogowany();
  const wykaz = zalogowany
    ? await wykazKlauzul({ q: fraza, branza: wybranaBranza, strona })
    : null;

  return (
    <UkladBazy
      sciezka={[
        { etykieta: "Start", adres: "/" },
        { etykieta: "Strefa przepisów", adres: "/przepisy" },
        { etykieta: "Klauzule niedozwolone" },
      ]}
      tytul="Klauzule niedozwolone"
      podtytul="Rejestr postanowień wzorców umów uznanych za niedozwolone, z sygnaturą wyroku i branżą."
    >
      {!zalogowany ? (
        <ZaproszenieBazy sciezkaPowrotu={adresBazowy} co="Rejestr klauzul niedozwolonych" />
      ) : wykaz === null ? (
        <BladOdczytu co="rejestr klauzul" />
      ) : (
        <>
          <form action="/klauzule" method="get" role="search" className="mb-8">
            <label htmlFor="q" className="block text-sm font-medium mb-2">
              Szukaj w treści klauzul
            </label>
            <div className="flex gap-2">
              <input
                id="q"
                name="q"
                type="search"
                defaultValue={fraza}
                maxLength={200}
                placeholder="np. opłata za rezygnację z umowy"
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

          {(wykaz.branze ?? []).length > 0 && (
            <section className="mb-8">
              <h2 className="text-sm font-semibold mb-3">Branże</h2>
              <ul className="flex flex-wrap gap-2">
                <li>
                  <Link
                    href="/klauzule"
                    className={`inline-block rounded-full border px-3 py-1.5 text-xs ${
                      wybranaBranza
                        ? "border-[var(--color-border)]"
                        : "border-[var(--color-brand-primary)] bg-[var(--color-brand-50)]"
                    }`}
                  >
                    Wszystkie ({wykaz.razem})
                  </Link>
                </li>
                {(wykaz.branze ?? [])
                  .filter((b) => b.branza)
                  .map((b) => (
                    <li key={b.branza as string}>
                      <Link
                        href={`/klauzule?branza=${encodeURIComponent(b.branza as string)}`}
                        className={`inline-block rounded-full border px-3 py-1.5 text-xs ${
                          wybranaBranza === b.branza
                            ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-50)]"
                            : "border-[var(--color-border)]"
                        }`}
                      >
                        {b.branza} ({b.n})
                      </Link>
                    </li>
                  ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="text-lg font-semibold mb-4">
              {wykaz.razem.toLocaleString("pl-PL")} klauzul w rejestrze
            </h2>
            {wykaz.klauzule.length === 0 ? (
              <p className="rounded-xl border border-[var(--color-border)] p-4 text-sm">
                Brak klauzul odpowiadających zapytaniu.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {wykaz.klauzule.map((k) => (
                  <li key={k.id} className="py-4">
                    <Link
                      href={`/klauzule/${k.id}`}
                      className="font-medium hover:text-[var(--color-brand-gold)] transition-colors"
                    >
                      Pozycja rejestru {k.numer || k.id}
                    </Link>
                    <p className="text-sm text-[var(--color-text-secondary)] mt-1">{k.tresc}</p>
                    <p className="text-xs text-[var(--color-text-muted)] mt-1">
                      {[k.branza, k.sygn_sokik, k.data_wyroku].filter(Boolean).join(" · ")}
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
