// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileDown } from "lucide-react";
import { czyZalogowany } from "@/lib/sesja";
import { kartaOrzeczenia, numerZIndeksem } from "@/lib/repozytorium-lex";
import UkladBazy, { ZaproszenieBazy, BladOdczytu } from "@/components/lex/UkladBazy";
import { kluczDoSegmentu } from "@/app/repozytorium/przepisy-proxy";
import { segmentJednostki } from "@/data/przepisy";
import ZapiszWPrzestrzeni from "@/components/konto/ZapiszWPrzestrzeni";

export const metadata: Metadata = {
  title: "Orzeczenie — baza Danaco LEX",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function StronaOrzeczenia({ params }: Props) {
  const { id } = await params;
  const numer = Number(id);
  if (!Number.isInteger(numer) || numer < 1) notFound();

  const sciezkaPowrotu = `/orzeczenia/${numer}`;
  const zalogowany = await czyZalogowany();
  const karta = zalogowany ? await kartaOrzeczenia(numer) : null;
  const o = karta?.orzeczenie;

  return (
    <UkladBazy
      sciezka={[
        { etykieta: "Start", adres: "/" },
        { etykieta: "Strefa przepisów", adres: "/przepisy" },
        { etykieta: "Orzecznictwo", adres: "/repozytorium/orzecznictwo" },
        { etykieta: o?.sygnatura ?? "Orzeczenie" },
      ]}
      tytul={o?.sygnatura ?? "Orzeczenie"}
      podtytul={
        o
          ? [o.sad_pelny || o.sad, o.rodzaj, o.data_wyroku, o.dziedzina].filter(Boolean).join(" · ") ||
            undefined
          : undefined
      }
    >
      {!zalogowany ? (
        <ZaproszenieBazy sciezkaPowrotu={sciezkaPowrotu} co="Orzecznictwo bazy Danaco LEX" />
      ) : !karta || !o ? (
        <BladOdczytu co="karta orzeczenia" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-4 mb-8">
            {o.danaco_sygnatura ? (
              <span className="font-mono text-xs rounded-full border border-[var(--color-brand-gold)]/50 px-3 py-1.5">
                {o.danaco_sygnatura}
              </span>
            ) : null}
            <a
              href={`/orzeczenia/${numer}/pdf`}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-brand-primary)] text-white px-4 py-2 text-sm font-medium"
            >
              <FileDown size={15} aria-hidden="true" /> Pobierz orzeczenie w PDF
            </a>
            <ZapiszWPrzestrzeni pozycja={{ rodzaj: "orzeczenie", id: numer }} />
            {karta.ranking > 0 ? (
              <span className="text-sm text-[var(--color-text-muted)]">
                Cytowane {karta.ranking.toLocaleString("pl-PL")} razy
              </span>
            ) : null}
          </div>

          {/* Teza przed uzasadnieniem — w wykazach idzie sama teza, pełny tekst
              otwiera się dopiero tutaj (§ 7). */}
          {o.teza ? (
            <section className="mb-8">
              <h2 className="text-lg font-semibold mb-2">Teza</h2>
              <blockquote className="rounded-xl border-l-4 border-[var(--color-brand-gold)] bg-[var(--color-bg-surface)] p-5 whitespace-pre-wrap leading-relaxed">
                {o.teza}
              </blockquote>
            </section>
          ) : (
            <p className="rounded-xl border border-[var(--color-border)] p-4 text-sm mb-8">
              To orzeczenie nie ma w bazie zredagowanej tezy — poniżej pełne uzasadnienie.
            </p>
          )}

          {karta.autotezy.length > 0 && (
            <section className="mb-8">
              <h2 className="text-lg font-semibold mb-2">Tezy wyprowadzone z uzasadnienia</h2>
              <ul className="space-y-3">
                {karta.autotezy.map((a) => (
                  <li key={a.pozycja} className="rounded-xl border border-[var(--color-border)] p-4">
                    {a.norma ? (
                      <p className="text-xs text-[var(--color-text-muted)] mb-1">{a.norma}</p>
                    ) : null}
                    <p className="text-sm leading-relaxed">{a.teza}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {karta.tekst ? (
            <section className="mb-10">
              <details>
                <summary className="cursor-pointer text-lg font-semibold mb-3">
                  Pokaż pełne uzasadnienie
                  {o.tekst_znakow
                    ? ` (${o.tekst_znakow.toLocaleString("pl-PL")} znaków)`
                    : ""}
                </summary>
                {/* Pełna treść, bez ucinania i bez wielokropka. */}
                <article className="prose max-w-none whitespace-pre-wrap leading-relaxed mt-4">
                  {karta.tekst}
                </article>
              </details>
            </section>
          ) : (
            <p className="rounded-xl border border-[var(--color-border)] p-4 text-sm mb-10">
              Baza nie ma pełnego tekstu tego orzeczenia.
            </p>
          )}

          {karta.przepisy.length > 0 && (
            <section className="mb-10">
              <h2 className="text-lg font-semibold mb-3">Powołane przepisy</h2>
              <ul className="flex flex-wrap gap-2">
                {karta.przepisy.map((p, i) => (
                  <li key={`${p.akt_skrot}-${p.numer}-${i}`}>
                    <Link
                      href={`/repozytorium/akt/${encodeURIComponent(kluczDoSegmentu(p.akt_skrot))}/${segmentJednostki(p.numer)}`}
                      className="inline-block rounded-full border border-[var(--color-border)] px-3 py-1.5 text-xs hover:border-[var(--color-brand-primary)]"
                    >
                      {p.oznaczenie || `art. ${numerZIndeksem(p.numer)}`}
                      {p.paragraf ? ` § ${p.paragraf}` : ""}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {karta.linie.length > 0 && (
            <section className="mb-10">
              <h2 className="text-lg font-semibold mb-3">Linie orzecznicze z tym orzeczeniem</h2>
              <ul className="space-y-2">
                {karta.linie.map((l) => (
                  <li key={l.id}>
                    <Link href={`/linie/${l.id}`} className="underline underline-offset-2 hover:text-[var(--color-brand-gold-ink)]">
                      {l.tytul}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {karta.klauzule.length > 0 && (
            <section className="mb-10">
              <h2 className="text-lg font-semibold mb-3">Klauzule niedozwolone z tego wyroku</h2>
              <ul className="space-y-2">
                {karta.klauzule.map((k) => (
                  <li key={k.id}>
                    <Link href={`/klauzule/${k.id}`} className="underline underline-offset-2 hover:text-[var(--color-brand-gold-ink)]">
                      Pozycja rejestru {k.numer || k.id}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {karta.cytowane_przez.razem > 0 && (
            <section>
              <h2 className="text-lg font-semibold mb-3">
                Cytowane w orzeczeniach — {karta.cytowane_przez.razem.toLocaleString("pl-PL")}
              </h2>
              <ul className="divide-y divide-[var(--color-border)]">
                {karta.cytowane_przez.lista.map((c) => (
                  <li key={c.zrodlo_id} className="py-2">
                    <Link href={`/orzeczenia/${c.zrodlo_id}`} className="underline underline-offset-2 hover:text-[var(--color-brand-gold-ink)]">
                      {c.sygnatura}
                    </Link>
                    <span className="text-xs text-[var(--color-text-muted)] ml-2">{c.data_wyroku}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </UkladBazy>
  );
}
