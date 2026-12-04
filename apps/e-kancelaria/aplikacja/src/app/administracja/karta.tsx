// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { ReactNode } from "react";

/** Karta raportu — jeden blok danych z tytulem i opcjonalnym wyjasnieniem. */
export function Karta({
  tytul,
  opis,
  children,
}: {
  tytul: string;
  opis?: string;
  children: ReactNode;
}) {
  return (
    <section className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
      <h2 className="text-lg font-bold font-display text-[var(--color-text-primary)]">{tytul}</h2>
      {opis && <p className="text-sm text-[var(--color-text-muted)] mt-1 mb-4">{opis}</p>}
      {!opis && <div className="mb-4" />}
      {children}
    </section>
  );
}

/** Pojedyncza liczba z podpisem. */
export function Liczba({
  wartosc,
  podpis,
  uwaga,
}: {
  wartosc: string | number;
  podpis: string;
  uwaga?: string;
}) {
  return (
    <div>
      <p className="text-3xl font-bold font-display text-[var(--color-text-primary)]">{wartosc}</p>
      <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">{podpis}</p>
      {uwaga && <p className="text-xs text-[var(--color-text-muted)] mt-1">{uwaga}</p>}
    </div>
  );
}

/** Lista klucz-wartosc, posortowana malejaco. */
export function Wykaz({ dane, pusty }: { dane: Record<string, number>; pusty: string }) {
  const pary = Object.entries(dane).sort((a, b) => b[1] - a[1]);
  if (!pary.length) {
    return <p className="text-sm text-[var(--color-text-muted)]">{pusty}</p>;
  }
  const max = Math.max(...pary.map(([, v]) => v)) || 1;
  return (
    <ul className="space-y-2">
      {pary.map(([k, v]) => (
        <li key={k} className="flex items-center gap-3">
          <span className="text-sm text-[var(--color-text-secondary)] w-48 shrink-0 truncate" title={k}>{k}</span>
          <span className="flex-1 h-2 rounded-full bg-[var(--color-bg-surface-2)] overflow-hidden">
            <span
              className="block h-full rounded-full bg-[var(--color-brand-primary)]"
              style={{ width: `${Math.round((v / max) * 100)}%` }}
            />
          </span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] w-12 text-right">{v}</span>
        </li>
      ))}
    </ul>
  );
}

/** Komunikat, gdy zrodlo danych milczy. */
export function BrakDanych({ tresc }: { tresc: string }) {
  return (
    <p className="text-sm text-[var(--color-text-muted)] bg-[var(--color-bg-surface-2)] rounded-[var(--radius-card)] p-4">
      {tresc}
    </p>
  );
}
