// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { czyZalogowany } from "@/lib/sesja";
import { kartaKomentarza, nazwyAktow } from "@/lib/repozytorium-lex";
import UkladBazy, { ZaproszenieBazy, BladOdczytu } from "@/components/lex/UkladBazy";
import { kluczDoSegmentu } from "@/app/repozytorium/przepisy-proxy";
import { segmentJednostki } from "@/data/przepisy";

export const metadata: Metadata = {
  title: "Komentarz — baza Danaco LEX",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function StronaKomentarza({ params }: Props) {
  const { id } = await params;
  const numer = Number(id);
  if (!Number.isInteger(numer) || numer < 1) notFound();

  const sciezkaPowrotu = `/komentarze/${numer}`;
  const zalogowany = await czyZalogowany();
  const karta = zalogowany ? await kartaKomentarza(numer) : null;
  const k = karta?.komentarz;
  const nazwy = k ? await nazwyAktow([k.kodeks]) : new Map<string, string>();
  const nazwaAktu = k ? nazwy.get(k.kodeks) || k.kodeks : "";

  return (
    <UkladBazy
      sciezka={[
        { etykieta: "Start", adres: "/" },
        { etykieta: "Strefa przepisów", adres: "/przepisy" },
        { etykieta: "Komentarze", adres: "/komentarze" },
        { etykieta: k ? `art. ${k.numer_artykulu ?? "—"}` : "Komentarz" },
      ]}
      tytul={k ? `${nazwaAktu}${k.numer_artykulu ? ` — art. ${k.numer_artykulu}` : ""}` : "Komentarz"}
      podtytul={k?.tytul_artykulu ?? undefined}
    >
      {!zalogowany ? (
        <ZaproszenieBazy sciezkaPowrotu={sciezkaPowrotu} co="Komentarze bazy Danaco LEX" />
      ) : !k ? (
        <BladOdczytu co="karta komentarza" />
      ) : (
        <>
          <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-2 text-sm mb-8 rounded-xl border border-[var(--color-border)] p-5">
            {[
              ["Autor", k.autor],
              ["Publikacja", k.publikacja],
              ["Wydawnictwo", k.wydawnictwo],
              ["Rok wydania", k.rok_wydania],
              ["Stan prawny", k.stan_prawny],
              ["Objętość", k.liczba_znakow ? `${k.liczba_znakow.toLocaleString("pl-PL")} znaków` : null],
            ]
              .filter(([, w]) => w)
              .map(([e, w]) => (
                <div key={String(e)}>
                  <dt className="text-[var(--color-text-muted)]">{e}</dt>
                  <dd className="font-medium">{w}</dd>
                </div>
              ))}
          </dl>

          {/* Pełna treść, bez ucinania i bez wielokropka (§ 7). */}
          {k.tresc ? (
            <article className="prose max-w-none whitespace-pre-wrap leading-relaxed">
              {k.tresc}
            </article>
          ) : (
            <p className="rounded-xl border border-[var(--color-border)] p-4 text-sm">
              Ten komentarz nie ma w bazie zapisanej treści — została sama metryka.
            </p>
          )}

          <nav aria-label="Dalej" className="mt-10 flex flex-wrap gap-4 text-sm">
            <Link href={`/komentarze?kodeks=${encodeURIComponent(k.kodeks)}`} className="hover:underline">
              Wszystkie komentarze do aktu: {nazwaAktu}
            </Link>
            {k.numer_artykulu ? (
              <Link
                href={`/repozytorium/akt/${encodeURIComponent(kluczDoSegmentu(k.kodeks))}/${segmentJednostki(k.numer_artykulu)}`}
                className="hover:underline"
              >
                Treść art. {k.numer_artykulu} w repozytorium
              </Link>
            ) : null}
            <Link
              href={`/repozytorium/akt/${encodeURIComponent(kluczDoSegmentu(k.kodeks))}`}
              className="hover:underline"
            >
              Akt w repozytorium
            </Link>
          </nav>
        </>
      )}
    </UkladBazy>
  );
}
