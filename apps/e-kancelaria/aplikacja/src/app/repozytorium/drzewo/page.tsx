// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { czyZalogowany } from "@/lib/sesja";
import { drzewoAktow } from "@/lib/repozytorium-lex";
import UkladBazy, { ZaproszenieBazy, BladOdczytu, Stronicowanie } from "@/components/lex/UkladBazy";
import { kluczDoSegmentu } from "../przepisy-proxy";

export const metadata: Metadata = {
  title: "Drzewo repozytorium prawa — Danaco LEX",
  description: "Cała baza aktów prawnych w podziale publikator → rocznik → akt.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** Odmiana rzeczownika po liczbie: 1 akt, 2 akty, 5 aktów. */
function odmianaAktow(n: number): string {
  const dziesiatki = n % 100;
  const jednosci = n % 10;
  if (n === 1) return "akt";
  if (jednosci >= 2 && jednosci <= 4 && (dziesiatki < 12 || dziesiatki > 14)) return "akty";
  return "aktów";
}

interface Props {
  searchParams: Promise<{ publikator?: string; rocznik?: string; strona?: string }>;
}

export default async function StronaDrzewa({ searchParams }: Props) {
  const { publikator, rocznik, strona: s } = await searchParams;
  const wybranyPublikator = (publikator || "").slice(0, 40).trim();
  const wybranyRocznik = (rocznik || "").slice(0, 4).trim();
  const strona = Math.max(1, Number(s) || 1);

  const p = new URLSearchParams();
  if (wybranyPublikator) p.set("publikator", wybranyPublikator);
  if (wybranyRocznik) p.set("rocznik", wybranyRocznik);
  const adresBazowy = p.toString() ? `/repozytorium/drzewo?${p}` : "/repozytorium/drzewo";

  const zalogowany = await czyZalogowany();
  const poziom = zalogowany
    ? await drzewoAktow(wybranyPublikator, wybranyRocznik, strona)
    : null;

  const sciezka = [
    { etykieta: "Start", adres: "/" },
    { etykieta: "Strefa przepisów", adres: "/przepisy" },
    { etykieta: "Repozytorium", adres: "/repozytorium" },
    ...(wybranyPublikator
      ? [{ etykieta: "Drzewo", adres: "/repozytorium/drzewo" }]
      : [{ etykieta: "Drzewo" }]),
    ...(wybranyPublikator && wybranyRocznik
      ? [
          {
            etykieta: wybranyPublikator,
            adres: `/repozytorium/drzewo?publikator=${encodeURIComponent(wybranyPublikator)}`,
          },
          { etykieta: wybranyRocznik },
        ]
      : wybranyPublikator
        ? [{ etykieta: wybranyPublikator }]
        : []),
  ];

  return (
    <UkladBazy
      sciezka={sciezka}
      tytul="Drzewo repozytorium prawa"
      podtytul="Cała zawartość bazy w podziale publikator → rocznik → akt. Żaden akt nie zostaje poza drzewem."
    >
      {!zalogowany ? (
        <ZaproszenieBazy sciezkaPowrotu={adresBazowy} co="Repozytorium bazy Danaco LEX" />
      ) : poziom === null ? (
        <BladOdczytu co="drzewo repozytorium" />
      ) : poziom.poziom === "publikator" ? (
        <section>
          <p className="text-sm text-[var(--color-text-secondary)] mb-5">
            {(poziom.aktow_lacznie ?? 0).toLocaleString("pl-PL")}{" "}
            {odmianaAktow(poziom.aktow_lacznie ?? 0)} w bazie.
          </p>
          <ul className="divide-y divide-[var(--color-border)]">
            {(poziom.galezie ?? []).map((g) => (
              <li key={g.nazwa} className="py-3 flex justify-between gap-4">
                <Link
                  href={`/repozytorium/drzewo?publikator=${encodeURIComponent(g.nazwa)}`}
                  className="font-medium hover:text-[var(--color-brand-gold)]"
                >
                  {g.nazwa}
                </Link>
                <span className="text-sm text-[var(--color-text-muted)] shrink-0">
                  {(g.aktow ?? 0).toLocaleString("pl-PL")} {odmianaAktow(g.aktow ?? 0)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : poziom.poziom === "rocznik" ? (
        <section>
          <h2 className="text-lg font-semibold mb-4">{poziom.publikator} — roczniki</h2>
          <ul className="grid sm:grid-cols-3 gap-x-8">
            {(poziom.galezie ?? []).map((g) => (
              <li key={g.nazwa} className="py-2 flex justify-between gap-4">
                <Link
                  href={`/repozytorium/drzewo?publikator=${encodeURIComponent(poziom.publikator || "")}&rocznik=${encodeURIComponent(g.nazwa)}`}
                  className="hover:text-[var(--color-brand-gold)]"
                >
                  {g.nazwa === "—" ? "bez rocznika" : g.nazwa}
                </Link>
                <span className="text-sm text-[var(--color-text-muted)] shrink-0">{g.aktow}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section>
          <h2 className="text-lg font-semibold mb-4">
            {poziom.publikator} · {poziom.rocznik} — {(poziom.razem ?? 0).toLocaleString("pl-PL")}{" "}
            {odmianaAktow(poziom.razem ?? 0)}
          </h2>
          <ul className="divide-y divide-[var(--color-border)]">
            {(poziom.akty ?? []).map((a) => (
              <li key={a.skrot} className="py-4">
                <Link
                  href={`/repozytorium/akt/${encodeURIComponent(kluczDoSegmentu(a.skrot))}`}
                  className="font-medium hover:text-[var(--color-brand-gold)]"
                >
                  {a.nazwa}
                </Link>
                <p className="text-xs text-[var(--color-text-muted)] mt-1">
                  {[a.publikator, a.status, a.jednostek ? `${a.jednostek} jednostek` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </li>
            ))}
          </ul>
          <Stronicowanie
            adresBazowy={adresBazowy}
            strona={poziom.strona ?? 1}
            razem={poziom.razem ?? 0}
            naStrone={poziom.na_strone ?? 50}
          />
        </section>
      )}
    </UkladBazy>
  );
}
