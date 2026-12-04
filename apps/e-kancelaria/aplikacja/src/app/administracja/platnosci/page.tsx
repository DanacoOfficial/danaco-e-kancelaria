// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { pobierzPlatnosci } from "@/lib/statystyki";
import { Karta, Liczba, BrakDanych } from "../karta";
import { kwota, wplywy } from "../kwoty";

export const dynamic = "force-dynamic";

// `utworzona` przychodzi w milisekundach (lib/statystyki.ts); mnożenie przez 1000 dawało daty z dalekiej przyszłości.
function kiedy(ms: number): string {
  return new Date(ms).toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" });
}

export default async function PlatnosciAdministracji() {
  const p = await pobierzPlatnosci(30);

  if (!p) {
    return (
      <Karta tytul="Płatności">
        <BrakDanych tresc="Brak klucza Stripe albo konto nie odpowiedziało na zapytanie." />
      </Karta>
    );
  }

  return (
    <div className="space-y-6">
      <Karta tytul={`Sesje z ostatnich ${p.okno_dni} dni`} opis="Prosto z konta Stripe, bez pośrednictwa bazy.">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <Liczba wartosc={p.sesji} podpis="sesji utworzonych" />
          <Liczba wartosc={p.oplaconych} podpis="opłaconych" />
          <Liczba wartosc={p.otwartych} podpis="otwartych" uwaga={`${p.wygaslych} wygasłych`} />
          <Liczba wartosc={wplywy(p.kwota_oplacona_zl, p.kwota_oplacona_eur)} podpis="wpłynęło" />
        </div>
      </Karta>

      <Karta tytul="Ostatnie sesje">
        {p.ostatnie?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--color-text-muted)] border-b border-[var(--color-border-subtle)]">
                  <th className="py-2 pr-4 font-semibold">Sesja</th>
                  <th className="py-2 pr-4 font-semibold">Stan</th>
                  <th className="py-2 pr-4 font-semibold">Płatność</th>
                  <th className="py-2 pr-4 font-semibold text-right">Kwota</th>
                  <th className="py-2 font-semibold">Utworzona</th>
                </tr>
              </thead>
              <tbody>
                {p.ostatnie.map((s) => (
                  <tr key={s.id} className="border-b border-[var(--color-border-subtle)] last:border-0">
                    <td className="py-2 pr-4 font-mono text-xs">{s.id.slice(-12)}</td>
                    <td className="py-2 pr-4">{s.status}</td>
                    <td className="py-2 pr-4">
                      <span className={s.payment_status === "paid" ? "text-[var(--color-brand-primary)] font-semibold" : "text-[var(--color-text-muted)]"}>
                        {s.payment_status}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-right">{kwota(s.kwota_zl, s.waluta, 2)}</td>
                    <td className="py-2 text-[var(--color-text-muted)]">{kiedy(s.utworzona)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <BrakDanych tresc="Brak sesji w tym okresie." />
        )}
      </Karta>
    </div>
  );
}
