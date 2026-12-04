// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { czyZalogowany } from "@/lib/sesja";
import { wpisPoSkrocie, segmentJednostki, jednostkaCzytelnie } from "@/data/przepisy";
import {
  pobierzMetrykeAktu,
  spisJednostek,
  segmentDoKlucza,
  kluczDoSegmentu,
} from "../../przepisy-proxy";
import ZaproszenieKonta from "../../ZaproszenieKonta";

export const metadata: Metadata = {
  title: "Akt w repozytorium bazy Danaco LEX",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

// Okno spisu jednostek. Odczyt 24 numerów przez proxy zmierzono na 1,13 s
// (05.09.2026); szersze okno wydłuża odpowiedź bez pożytku dla czytającego.
const OKNO = 24;

interface Props {
  params: Promise<{ skrot: string }>;
  searchParams: Promise<{ od?: string }>;
}

export default async function StronaAktuRepozytorium({ params, searchParams }: Props) {
  const { skrot } = await params;
  const { od } = await searchParams;
  const kluczAktu = segmentDoKlucza(skrot);
  if (!kluczAktu) notFound();

  const odNumeru = Math.max(1, Number(od) || 1);
  const wpis = wpisPoSkrocie(kluczAktu);
  const sciezka = `/repozytorium/akt/${encodeURIComponent(kluczDoSegmentu(kluczAktu))}`;
  const zalogowany = await czyZalogowany();

  if (!zalogowany) {
    return (
      <>
        <Navbar />
        <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-20">
          <div className="mx-auto max-w-3xl px-6">
            <ZaproszenieKonta sciezkaPowrotu={sciezka} />
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const [metryka, jednostki] = await Promise.all([
    pobierzMetrykeAktu(kluczAktu),
    spisJednostek(kluczAktu, odNumeru, OKNO),
  ]);

  // Akt, którego baza nie zna ani z metryki, ani z żadnej jednostki w oknie
  // początkowym, nie istnieje w zbiorze — strona nie udaje, że istnieje.
  if (!metryka && jednostki.length === 0 && odNumeru === 1) notFound();

  const nazwa = metryka?.nazwa || wpis?.nazwa || kluczAktu;

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-20">
        <div className="mx-auto max-w-3xl px-6">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            <Link href="/" className="hover:underline">Start</Link> ·{" "}
            <Link href="/repozytorium" className="hover:underline">Repozytorium bazy</Link> · {nazwa}
          </nav>

          <span className="text-xs font-mono text-[var(--color-brand-gold)]">
            {wpis?.skrot || kluczAktu}
          </span>
          <h1 className="text-3xl font-semibold mt-1 mb-4">{nazwa}</h1>

          {metryka && (
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm rounded-xl border border-[var(--color-border)] p-4 mb-8">
              {metryka.status && (<><dt className="text-[var(--color-text-muted)]">Stan</dt><dd>{metryka.status}</dd></>)}
              {metryka.wejscieWZycie && (<><dt className="text-[var(--color-text-muted)]">Wejście w życie</dt><dd>{metryka.wejscieWZycie}</dd></>)}
              {metryka.wersjaOd && (<><dt className="text-[var(--color-text-muted)]">Tekst w wersji od</dt><dd>{metryka.wersjaOd}</dd></>)}
              {metryka.publikator && (<><dt className="text-[var(--color-text-muted)]">Publikator</dt><dd>{metryka.publikator}</dd></>)}
            </dl>
          )}

          {wpis?.indeksowany && (
            <p className="text-sm mb-8">
              Wybrane artykuły tego aktu mają też stronę publiczną:{" "}
              <Link href={`/przepisy/${wpis.slug}`} className="underline">
                /przepisy/{wpis.slug}
              </Link>
            </p>
          )}

          <h2 className="text-lg font-semibold mb-1">
            Jednostki redakcyjne — od art. {odNumeru}
          </h2>
          <p className="text-xs text-[var(--color-text-muted)] mb-4">
            Spis składany odczytem kolejnych numerów, bo baza nie ma jeszcze trasy
            listującej jednostki aktu. Widać w nim numerację ciągłą wraz z artykułami
            z indeksem górnym; jednostka o numerze spoza okna jest osiągalna przez
            przejście dalej albo przez wyszukiwanie w repozytorium.
          </p>

          {jednostki.length === 0 ? (
            <p className="rounded-xl border border-[var(--color-border)] p-4 text-sm">
              W oknie od art. {odNumeru} do art. {odNumeru + OKNO - 1} baza nie ma
              jednostek tego aktu.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {jednostki.map((j) => (
                <li key={j.numerKanon || j.numer}>
                  <Link
                    href={`${sciezka}/${segmentJednostki(j.numer, j.numerKanon)}`}
                    className="flex items-center justify-between gap-4 py-3 hover:text-[var(--color-brand-gold)] transition-colors"
                  >
                    <span>
                      Art. {jednostkaCzytelnie(j.numer, j.numerKanon)}
                      {j.tytul ? ` — ${j.tytul}` : ""}
                    </span>
                    <span aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <nav aria-label="Kolejne jednostki" className="flex gap-4 mt-6 text-sm">
            {odNumeru > 1 && (
              <Link href={`${sciezka}?od=${Math.max(1, odNumeru - OKNO)}`} className="hover:underline">
                ← Poprzednie {OKNO}
              </Link>
            )}
            <Link href={`${sciezka}?od=${odNumeru + OKNO}`} className="hover:underline">
              Następne {OKNO} →
            </Link>
          </nav>

          <p className="text-xs text-[var(--color-text-muted)] mt-10">
            Treść pochodzi z bazy Danaco LEX i jest podawana w całości.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
