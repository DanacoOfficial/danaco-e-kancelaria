// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { czyZalogowany } from "@/lib/sesja";
import { drzewoOrzecznictwa, wykazOrzeczen, slowniki } from "@/lib/repozytorium-lex";
import UkladBazy, { ZaproszenieBazy, BladOdczytu, Stronicowanie } from "@/components/lex/UkladBazy";

export const metadata: Metadata = {
  title: "Orzecznictwo według dziedzin i sądów — Danaco LEX",
  description: "Orzecznictwo bazy Danaco LEX w podziale dziedzina prawa → rodzaj sądu → sąd.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ dziedzina?: string; sad_typ?: string; strona?: string; wykaz?: string }>;
}

export default async function StronaOrzecznictwa({ searchParams }: Props) {
  const { dziedzina, sad_typ, strona: s, wykaz: czyWykaz } = await searchParams;
  const wybranaDziedzina = (dziedzina || "").slice(0, 40).trim();
  const wybranySad = (sad_typ || "").slice(0, 20).trim();
  const strona = Math.max(1, Number(s) || 1);

  const p = new URLSearchParams();
  if (wybranaDziedzina) p.set("dziedzina", wybranaDziedzina);
  if (wybranySad) p.set("sad_typ", wybranySad);
  const adresBazowy = p.toString()
    ? `/repozytorium/orzecznictwo?${p}`
    : "/repozytorium/orzecznictwo";

  const zalogowany = await czyZalogowany();
  const poziom = zalogowany ? await drzewoOrzecznictwa(wybranaDziedzina, wybranySad) : null;
  // Wykaz orzeczeń usługa filtruje po rodzaju sądu; dziedzina zawęża sam
  // podział drzewa. Mówimy o tym wprost pod wykazem, zamiast sugerować
  // zawężenie, którego baza nie robi.
  // Wykaz orzeczeń wchodzi dopiero na jawne żądanie. Powód jest zmierzony:
  // wykaz wojewódzkich sądów administracyjnych (1,8 mln pozycji) liczy się
  // w usłudze repozytorium 84–92 s, więc ładowany z drzewa zatrzymywałby
  // stronę na dwie minuty przy każdym wejściu. Drzewo zostaje natychmiastowe,
  // a czekanie jest świadomym wyborem czytelnika.
  const pokazWykaz = czyWykaz === "1" && !!wybranySad;
  const wykaz = zalogowany && pokazWykaz ? await wykazOrzeczen({ sad: wybranySad, strona }) : null;
  // Gałęzie drzewa niosą kod rodzaju sądu („SO"), a § 7 zakazuje skrótów
  // w wykazach i nagłówkach — słownik zamienia kod na pełną nazwę organu.
  const slownik = zalogowany ? await slowniki() : null;
  const nazwaOrganu = (kod: string) =>
    slownik?.sady.find((x) => x.kod === kod)?.nazwa || kod;
  const nazwaSadu = nazwaOrganu(wybranySad);

  return (
    <UkladBazy
      sciezka={[
        { etykieta: "Start", adres: "/" },
        { etykieta: "Strefa przepisów", adres: "/przepisy" },
        { etykieta: "Repozytorium", adres: "/repozytorium" },
        ...(wybranaDziedzina
          ? [{ etykieta: "Orzecznictwo", adres: "/repozytorium/orzecznictwo" }]
          : [{ etykieta: "Orzecznictwo" }]),
        ...(wybranaDziedzina && wybranySad
          ? [
              {
                etykieta: wybranaDziedzina,
                adres: `/repozytorium/orzecznictwo?dziedzina=${encodeURIComponent(wybranaDziedzina)}`,
              },
              { etykieta: nazwaSadu },
            ]
          : wybranaDziedzina
            ? [{ etykieta: wybranaDziedzina }]
            : []),
      ]}
      tytul="Orzecznictwo według dziedzin i sądów"
      podtytul="Podział dziedzina prawa → rodzaj sądu → sąd. Nigdy jedna wielka tabela."
    >
      {!zalogowany ? (
        <ZaproszenieBazy sciezkaPowrotu={adresBazowy} co="Orzecznictwo bazy Danaco LEX" />
      ) : poziom === null ? (
        <BladOdczytu co="drzewo orzecznictwa" />
      ) : (
        <>
          <section className="mb-10">
            <h2 className="text-lg font-semibold mb-1">
              {poziom.poziom === "dziedzina"
                ? "Dziedziny prawa"
                : poziom.poziom === "rodzaj_sadu"
                  ? `${poziom.dziedzina} — rodzaje sądów`
                  : `${poziom.dziedzina} · ${nazwaSadu} — sądy`}
            </h2>
            {poziom.orzeczen_lacznie ? (
              <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                {poziom.orzeczen_lacznie.toLocaleString("pl-PL")} orzeczeń w bazie.
              </p>
            ) : null}
            <ul
              className={
                poziom.poziom === "sad"
                  ? "grid sm:grid-cols-2 gap-x-8"
                  : "divide-y divide-[var(--color-border)]"
              }
            >
              {poziom.galezie.map((g) => {
                const adres =
                  poziom.poziom === "dziedzina"
                    ? `/repozytorium/orzecznictwo?dziedzina=${encodeURIComponent(g.nazwa)}`
                    : poziom.poziom === "rodzaj_sadu"
                      ? `/repozytorium/orzecznictwo?dziedzina=${encodeURIComponent(poziom.dziedzina || "")}&sad_typ=${encodeURIComponent(g.nazwa)}`
                      : null;
                return (
                  <li key={g.nazwa} className="py-2.5 flex justify-between gap-4">
                    {adres ? (
                      <Link href={adres} className="hover:text-[var(--color-brand-gold)]">
                        {poziom.poziom === "rodzaj_sadu" ? nazwaOrganu(g.nazwa) : g.nazwa}
                      </Link>
                    ) : (
                      <span>{g.nazwa}</span>
                    )}
                    <span className="text-sm text-[var(--color-text-muted)] shrink-0">
                      {(g.orzeczen ?? 0).toLocaleString("pl-PL")}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {pokazWykaz && wykaz === null && (
            <p className="rounded-xl border border-[var(--color-border)] p-4 text-sm">
              Baza nie zdążyła policzyć tego wykazu. Największe zbiory (wojewódzkie sądy
              administracyjne — 1,8 mln orzeczeń) potrzebują do dwóch minut; spróbuj ponownie
              albo zawęź zapytanie w wyszukiwarce.
            </p>
          )}

          {poziom.poziom === "sad" && !pokazWykaz && (
            <section className="mb-10">
              <Link
                href={`${adresBazowy}${adresBazowy.includes("?") ? "&" : "?"}wykaz=1`}
                className="inline-block rounded-xl border border-[var(--color-border)] px-4 py-2.5 text-sm hover:border-[var(--color-brand-primary)]"
              >
                Pokaż orzeczenia tego rodzaju sądu
              </Link>
              <p className="text-xs text-[var(--color-text-muted)] mt-2">
                Wykaz najnowszych orzeczeń. Dla największych zbiorów baza liczy go do dwóch minut.
              </p>
            </section>
          )}

          {wykaz && (
            <section>
              <h2 className="text-lg font-semibold mb-1">
                Orzeczenia — {nazwaSadu}
              </h2>
              <p className="text-xs text-[var(--color-text-muted)] mb-4">
                Wykaz filtruje po rodzaju sądu. Podział na dziedziny działa w drzewie powyżej —
                baza nie łączy obu filtrów w jednym zapytaniu.
              </p>
              <ul className="divide-y divide-[var(--color-border)]">
                {wykaz.orzeczenia.map((o) => (
                  <li key={o.id} className="py-4">
                    <Link
                      href={`/orzeczenia/${o.id}`}
                      className="font-medium hover:text-[var(--color-brand-gold)]"
                    >
                      {o.sygnatura}
                    </Link>
                    <span className="text-xs text-[var(--color-text-muted)] ml-2">
                      {[o.sad, o.data_wyroku].filter(Boolean).join(" · ")}
                    </span>
                    {/* W wykazie sama teza — pełne uzasadnienie na karcie (§ 7). */}
                    {o.teza ? (
                      <p className="text-sm text-[var(--color-text-secondary)] mt-1">{o.teza}</p>
                    ) : null}
                    {o.danaco_sygnatura ? (
                      <p className="text-xs font-mono text-[var(--color-text-muted)] mt-1">
                        {o.danaco_sygnatura}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
              <Stronicowanie
                adresBazowy={`${adresBazowy}${adresBazowy.includes("?") ? "&" : "?"}wykaz=1`}
                strona={wykaz.strona}
                razem={Math.min(wykaz.razem, 5000 + wykaz.na_strone)}
                naStrone={wykaz.na_strone}
              />
            </section>
          )}
        </>
      )}
    </UkladBazy>
  );
}
