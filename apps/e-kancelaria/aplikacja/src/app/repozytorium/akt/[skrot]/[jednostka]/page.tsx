// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { czyZalogowany } from "@/lib/sesja";
import {
  wpisPoSkrocie,
  jednostkaZSegmentu,
  jednostkaCzytelnie,
  oznaczenieCzytelne,
} from "@/data/przepisy";
import { pobierzJednostke, segmentDoKlucza, kluczDoSegmentu } from "../../../przepisy-proxy";
import ZaproszenieKonta from "../../../ZaproszenieKonta";
import ZapiszWPrzestrzeni from "@/components/konto/ZapiszWPrzestrzeni";

export const metadata: Metadata = {
  title: "Jednostka redakcyjna w repozytorium bazy Danaco LEX",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ skrot: string; jednostka: string }>;
}

export default async function StronaJednostki({ params }: Props) {
  const { skrot, jednostka } = await params;
  const kluczAktu = segmentDoKlucza(skrot);
  const numer = jednostkaZSegmentu(jednostka);
  if (!kluczAktu || !numer) notFound();

  const sciezkaAktu = `/repozytorium/akt/${encodeURIComponent(kluczDoSegmentu(kluczAktu))}`;
  const sciezka = `${sciezkaAktu}/${jednostka}`;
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

  const j = await pobierzJednostke(kluczAktu, numer);
  if (!j) notFound();

  const wpis = wpisPoSkrocie(j.aktSkrot || kluczAktu);
  const nazwaAktu = j.aktNazwa || wpis?.nazwa || kluczAktu;

  // Baza oznacza jednostki aktów bez skrótu kluczem technicznym
  // („art. 46 USTAWA-Z-DNIA-22-MAJA-2003-R-O-DZIALALNOSCI-UBEZPIECZENIOWEJ-A149").
  // Taki nagłówek nic nie mówi, a nazwa aktu stoi wyżej w ścieżce i niżej
  // w metryce — więc w nagłówku zostaje samo oznaczenie jednostki.
  const oznaczenie = oznaczenieCzytelne(j.oznaczenie, j.numer, j.numerKanon);
  const naglowek =
    oznaczenie && oznaczenie.length <= 40
      ? oznaczenie
      : `Art. ${jednostkaCzytelnie(j.numer, j.numerKanon)}`;

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-20">
        <div className="mx-auto max-w-3xl px-6">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            <Link href="/" className="hover:underline">Start</Link> ·{" "}
            <Link href="/repozytorium" className="hover:underline">Repozytorium bazy</Link> ·{" "}
            <Link href={sciezkaAktu} className="hover:underline">{nazwaAktu}</Link> ·{" "}
            Art. {jednostkaCzytelnie(j.numer, j.numerKanon)}
          </nav>

          <h1 className="text-2xl sm:text-3xl font-semibold mb-2">
            {naglowek}
          </h1>
          {j.tytul && <p className="text-[var(--color-text-secondary)] mb-6">{j.tytul}</p>}

          {/* Treść w całości: to, co przyszło z bazy, trafia na stronę bez skracania. */}
          <div className="rounded-2xl border border-[var(--color-border)] p-6 whitespace-pre-line leading-relaxed">
            {j.tekst}
          </div>

          <p className="text-xs text-[var(--color-text-muted)] mt-4">
            {nazwaAktu}
            {j.publikator ? ` · ${j.publikator}` : ""} · treść pełna: {j.znakow} znaków.
            Źródło: baza Danaco LEX.
          </p>

          {j.cytat && (
            <p className="text-xs text-[var(--color-text-muted)] mt-2">
              Postać do cytowania: {j.cytat}
            </p>
          )}

          <div className="mt-6">
            <ZapiszWPrzestrzeni pozycja={{ rodzaj: "jednostka", akt: skrot, numer }} />
          </div>

          <p className="mt-8 text-sm">
            <Link href={sciezkaAktu} className="hover:underline">
              ← Spis jednostek: {nazwaAktu}
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
