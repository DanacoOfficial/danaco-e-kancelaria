// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { DopisekNetto } from "@/components/ui/CenaNetto";
import { CENA_ANALIZY, CENA_PISMA, adresKreatoraPomocy } from "@/data/landing-pomoc";
import { HASLO_CZASU_ANALIZY } from "@/data/czas-realizacji";
import type { WzorPisma } from "@/data/tresci/typy";

const PRZYCISK_GLOWNY =
  "inline-flex min-h-11 items-center justify-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors";

const WSPOLNE_NIE_ZROBI = [
  "nie przeczyta Twoich dokumentów ani nie sprawdzi dat, kwot i podstaw w Twojej sprawie,",
  "nie wybierze argumentów ani dowodów pasujących do Twoich faktów.",
];

/**
 * Panel „co wzór zrobi, a czego nie zrobi” i ścieżka do usługi (analiza i pismo; ceny netto ze stałych katalogu).
 * Umieszczany po instrukcji i po wzorze; bez nakładek, żeby nie zasłaniać kreatora i czatu.
 */
export default function PanelUslugi({ wzor, poziom = 2 }: { wzor: WzorPisma; poziom?: 2 | 3 }) {
  const H = poziom === 2 ? "h2" : "h3";
  const kreator = adresKreatoraPomocy(wzor.topic, wzor.podtyp);
  return (
    <section
      aria-labelledby={`panel-uslugi-${wzor.slug}-${poziom}`}
      className="my-10 rounded-2xl border-2 border-[var(--color-gold-alpha-35)] bg-[var(--color-bg-hero)] p-6 sm:p-8 text-[var(--color-text-light)]"
    >
      <H id={`panel-uslugi-${wzor.slug}-${poziom}`} className="text-2xl font-bold font-display mb-4 text-[var(--color-text-light)]">
        Co ten wzór zrobi, a czego nie zrobi za Ciebie
      </H>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <p className="text-sm font-semibold mb-2 text-[var(--color-brand-gold)]">Wzór pokazuje</p>
          <ul className="space-y-2 text-sm text-[var(--color-text-light-secondary)]">
            {["jakie elementy ma mieć pismo i w jakiej kolejności,", "gdzie wpisać swoje dane i fakty,", "jakie przepisy i terminy dotyczą tego pisma."].map((p) => (
              <li key={p} className="flex items-start gap-2">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--color-brand-400)]" aria-hidden="true" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold mb-2 text-[var(--color-brand-gold)]">Wzór nie zrobi za Ciebie</p>
          <ul className="space-y-2 text-sm text-[var(--color-text-light-secondary)]">
            {[...wzor.nieZrobi, ...WSPOLNE_NIE_ZROBI].map((p) => (
              <li key={p} className="flex items-start gap-2">
                <XCircle size={16} className="mt-0.5 shrink-0 text-[var(--color-text-light-muted)]" aria-hidden="true" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-6 text-base leading-relaxed text-[var(--color-text-light-secondary)]">
        Chcesz, żeby sprawdzono to w Twoich dokumentach? Analiza sprawy od {CENA_ANALIZY} zł<DopisekNetto />, analiza z projektem pisma od {CENA_PISMA} zł<DopisekNetto />.
        Kwotę VAT i cenę brutto zobaczysz przed zamówieniem. {HASLO_CZASU_ANALIZY} od zaksięgowania płatności.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href={kreator} className={PRZYCISK_GLOWNY}>
          Sprawdź swoją sprawę
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
        <Link
          href={`/pomoc/${wzor.pomoc}`}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-brand-gold)] underline underline-offset-2"
        >
          Zobacz, jak działa analiza i pismo online
        </Link>
      </div>
    </section>
  );
}
