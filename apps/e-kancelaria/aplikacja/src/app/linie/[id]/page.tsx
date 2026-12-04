// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { czyZalogowany } from "@/lib/sesja";
import { kartaLinii } from "@/lib/repozytorium-lex";
import UkladBazy, { ZaproszenieBazy, BladOdczytu } from "@/components/lex/UkladBazy";

export const metadata: Metadata = {
  title: "Linia orzecznicza — baza Danaco LEX",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function StronaLinii({ params }: Props) {
  const { id } = await params;
  const numer = Number(id);
  if (!Number.isInteger(numer) || numer < 1) notFound();

  const sciezkaPowrotu = `/linie/${numer}`;
  const zalogowany = await czyZalogowany();
  const karta = zalogowany ? await kartaLinii(numer) : null;
  const l = karta?.linia;

  return (
    <UkladBazy
      sciezka={[
        { etykieta: "Start", adres: "/" },
        { etykieta: "Strefa przepisów", adres: "/przepisy" },
        { etykieta: "Linie orzecznicze", adres: "/linie" },
        { etykieta: "Linia" },
      ]}
      tytul={l?.tytul ?? "Linia orzecznicza"}
      podtytul={
        l
          ? [l.dziedzina, l.rok, l.publikator].filter(Boolean).join(" · ") || undefined
          : undefined
      }
    >
      {!zalogowany ? (
        <ZaproszenieBazy sciezkaPowrotu={sciezkaPowrotu} co="Linie orzecznicze bazy Danaco LEX" />
      ) : !karta || !l ? (
        <BladOdczytu co="karta linii orzeczniczej" />
      ) : (
        <>
          {l.tresc ? (
            <article className="prose max-w-none whitespace-pre-wrap leading-relaxed mb-10">
              {l.tresc}
            </article>
          ) : (
            <p className="rounded-xl border border-[var(--color-border)] p-4 text-sm mb-10">
              Ta linia nie ma w bazie zapisanego opracowania — została metryka i wykaz orzeczeń.
            </p>
          )}

          <section>
            <h2 className="text-lg font-semibold mb-4">
              Orzeczenia w tej linii — {karta.orzeczenia.length}
            </h2>
            {karta.orzeczenia.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">
                Baza nie wiąże z tą linią żadnego orzeczenia.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {karta.orzeczenia.map((o) => (
                  <li key={`${o.sygnatura}-${o.id ?? "brak"}`} className="py-4">
                    <p className="font-medium">
                      {o.id ? (
                        <Link href={`/orzeczenia/${o.id}`} className="underline underline-offset-2 hover:text-[var(--color-brand-gold-ink)]">
                          {o.sygnatura}
                        </Link>
                      ) : (
                        o.sygnatura
                      )}
                      <span className="text-xs text-[var(--color-text-muted)] ml-2">
                        {[o.sad_typ, o.data_wyroku].filter(Boolean).join(" · ")}
                      </span>
                    </p>
                    {/* W wykazie sama teza; pełne uzasadnienie na karcie orzeczenia (§ 7). */}
                    {o.teza ? (
                      <p className="text-sm text-[var(--color-text-secondary)] mt-1">{o.teza}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <nav aria-label="Dalej" className="mt-10 flex flex-wrap gap-4 text-sm">
            {l.dziedzina ? (
              <Link href={`/linie?dziedzina=${encodeURIComponent(l.dziedzina)}`} className="hover:underline">
                Inne linie w dziedzinie: {l.dziedzina}
              </Link>
            ) : null}
            <Link href="/zagadnienia" className="hover:underline">
              Wykaz zagadnień
            </Link>
          </nav>
        </>
      )}
    </UkladBazy>
  );
}
