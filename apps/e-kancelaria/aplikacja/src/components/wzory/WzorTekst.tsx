// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { ReactNode } from "react";
import type { WierszWzoru } from "@/data/tresci/typy";

const POLE = /\{(\d+)\|([^}]+)\}/g;

const KLASA_STYLU: Record<NonNullable<WierszWzoru["styl"]>, string> = {
  prawo: "text-right",
  srodek: "text-center font-bold tracking-wide mt-5",
  lewo: "font-semibold mt-3",
  wciecie: "pl-6",
};

function Wiersz({ tekst }: { tekst: string }) {
  const czesci: ReactNode[] = [];
  let ostatni = 0;
  for (const m of tekst.matchAll(POLE)) {
    const poczatek = m.index ?? 0;
    if (poczatek > ostatni) czesci.push(tekst.slice(ostatni, poczatek));
    czesci.push(
      <mark
        key={`${poczatek}-${m[1]}`}
        className="rounded px-1 py-0.5 bg-[var(--color-brand-gold)]/[0.16] text-[var(--color-text-primary)]"
      >
        <sup aria-hidden="true" className="mr-0.5 text-[0.7em] font-bold text-[var(--color-brand-gold-ink)]">{m[1]}</sup>
        <span className="sr-only">Pole {m[1]}: </span>
        [{m[2]}]
      </mark>,
    );
    ostatni = poczatek + m[0].length;
  }
  if (ostatni < tekst.length) czesci.push(tekst.slice(ostatni));
  return <>{czesci}</>;
}

/**
 * Tekst wzoru pisma: wiersze z polami do uzupełnienia `{n|etykieta}` wyróżnionymi i ponumerowanymi.
 * Dane we wzorze są fikcyjne albo puste; to wzór ogólny, nie pismo w sprawie czytelnika.
 */
export default function WzorTekst({ wiersze, ucietyDo }: { wiersze: WierszWzoru[]; ucietyDo?: number }) {
  const widoczne = ucietyDo && ucietyDo > 0 ? wiersze.slice(0, ucietyDo) : wiersze;
  return (
    <div
      role="group"
      aria-label="Przykładowy wzór pisma"
      className="rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 sm:p-8 text-[15px] leading-relaxed text-[var(--color-text-primary)] font-serif space-y-2 print:border-0 print:p-0"
    >
      {widoczne.map((w, i) => (
        <p key={i} className={w.styl ? KLASA_STYLU[w.styl] : ""}>
          <Wiersz tekst={w.tekst} />
        </p>
      ))}
      {ucietyDo && ucietyDo > 0 && ucietyDo < wiersze.length && (
        <p aria-hidden="true" className="pt-2 text-center text-[var(--color-text-muted)]">[…]</p>
      )}
    </div>
  );
}
