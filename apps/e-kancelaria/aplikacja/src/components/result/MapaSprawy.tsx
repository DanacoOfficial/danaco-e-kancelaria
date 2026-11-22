// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { MapaSprawy as Mapa, PozycjaKarty } from "@/types";

interface MapaSprawyProps {
  mapa?: Mapa | null;
  karta?: PozycjaKarty[] | null;
}

/** Kompleksowa pomoc: mapa sprawy na salę sądową (21 sekcji) i karta kontrolna teczki. */
export default function MapaSprawy({ mapa, karta }: MapaSprawyProps) {
  const sekcje = mapa?.sekcje ?? [];
  const pozycje = karta ?? [];
  if (!sekcje.length && !pozycje.length) return null;
  return (
    <div className="mb-8 space-y-6">
      {sekcje.length > 0 && (
        <section className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
          <h3 className="text-lg font-semibold mb-1 font-display">Mapa sprawy</h3>
          <p className="text-xs text-[var(--color-text-muted)] mb-4">{sekcje.length} sekcji na salę sądową</p>
          <ol className="space-y-4">
            {sekcje.map((s, i) => (
              <li key={`${s.numer ?? i + 1}-${s.tytul}`}>
                <h4 className="text-sm font-semibold text-[var(--color-brand-primary)]">
                  {s.numer ?? i + 1}. {s.tytul}
                </h4>
                <ul className="mt-1 ml-4 list-disc space-y-0.5 text-sm text-[var(--color-text-secondary)]">
                  {(Array.isArray(s.pozycje) ? s.pozycje : []).map((p, j) => <li key={j}>{p}</li>)}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      )}
      {pozycje.length > 0 && (
        <section className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
          <h3 className="text-lg font-semibold mb-4 font-display">Karta kontrolna teczki</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-[var(--color-text-muted)]">
                  <th className="py-2 pr-3 font-semibold">Czynność</th>
                  <th className="py-2 pr-3 font-semibold">Termin</th>
                  <th className="py-2 pr-3 font-semibold">Podstawa</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {pozycje.map((p, i) => (
                  <tr key={i}>
                    <td className="py-2 pr-3">{p.czynnosc}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{p.termin || "—"}</td>
                    <td className="py-2 pr-3">{p.podstawa || "—"}</td>
                    <td className="py-2">{p.status || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
