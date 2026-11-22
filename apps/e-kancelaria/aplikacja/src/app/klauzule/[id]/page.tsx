// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { czyZalogowany } from "@/lib/sesja";
import { kartaKlauzuli } from "@/lib/repozytorium-lex";
import UkladBazy, { ZaproszenieBazy, BladOdczytu } from "@/components/lex/UkladBazy";

export const metadata: Metadata = {
  title: "Klauzula niedozwolona — baza Danaco LEX",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function StronaKlauzuli({ params }: Props) {
  const { id } = await params;
  const numer = Number(id);
  if (!Number.isInteger(numer) || numer < 1) notFound();

  const sciezkaPowrotu = `/klauzule/${numer}`;
  const zalogowany = await czyZalogowany();
  const karta = zalogowany ? await kartaKlauzuli(numer) : null;
  const k = karta?.klauzula;

  return (
    <UkladBazy
      sciezka={[
        { etykieta: "Start", adres: "/" },
        { etykieta: "Strefa przepisów", adres: "/przepisy" },
        { etykieta: "Klauzule niedozwolone", adres: "/klauzule" },
        { etykieta: k ? `Pozycja ${k.numer || k.id}` : "Klauzula" },
      ]}
      tytul={k ? `Klauzula niedozwolona — pozycja ${k.numer || k.id}` : "Klauzula niedozwolona"}
      podtytul={k ? [k.branza, k.status_rejestr].filter(Boolean).join(" · ") || undefined : undefined}
    >
      {!zalogowany ? (
        <ZaproszenieBazy sciezkaPowrotu={sciezkaPowrotu} co="Rejestr klauzul niedozwolonych" />
      ) : !karta || !k ? (
        <BladOdczytu co="karta klauzuli" />
      ) : (
        <>
          {/* Pełna treść postanowienia, bez skracania (§ 7). */}
          <blockquote className="rounded-xl border-l-4 border-[var(--color-brand-gold)] bg-[var(--color-bg-surface)] p-5 mb-8 whitespace-pre-wrap leading-relaxed">
            {k.tresc}
          </blockquote>

          <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-2 text-sm mb-10 rounded-xl border border-[var(--color-border)] p-5">
            {[
              ["Sygnatura wyroku", k.sygn_sokik],
              ["Data wyroku", k.data_wyroku],
              ["Sąd", k.sad],
              ["Data wpisu do rejestru", k.data_wpisu],
              ["Branża", k.branza],
              ["Stan wpisu", k.status_rejestr],
              ["Źródło", k.zrodlo],
            ]
              .filter(([, w]) => w)
              .map(([e, w]) => (
                <div key={String(e)}>
                  <dt className="text-[var(--color-text-muted)]">{e}</dt>
                  <dd className="font-medium">{w}</dd>
                </div>
              ))}
          </dl>

          {karta.orzeczenia.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold mb-4">Orzeczenia powiązane</h2>
              <ul className="divide-y divide-[var(--color-border)]">
                {karta.orzeczenia.map((o) => (
                  <li key={o.id} className="py-3">
                    <Link href={`/orzeczenia/${o.id}`} className="font-medium hover:text-[var(--color-brand-gold)]">
                      {o.sygnatura}
                    </Link>
                    <span className="text-xs text-[var(--color-text-muted)] ml-2">
                      {[o.sad_typ, o.data_wyroku].filter(Boolean).join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <nav aria-label="Dalej" className="mt-10 flex flex-wrap gap-4 text-sm">
            {k.branza ? (
              <Link href={`/klauzule?branza=${encodeURIComponent(k.branza)}`} className="hover:underline">
                Inne klauzule w branży: {k.branza}
              </Link>
            ) : null}
            <Link href="/klauzule" className="hover:underline">
              Cały rejestr klauzul
            </Link>
          </nav>
        </>
      )}
    </UkladBazy>
  );
}
