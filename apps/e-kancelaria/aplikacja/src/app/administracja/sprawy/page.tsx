// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { pobierzSprawy } from "@/lib/sprawy-admin";
import { ponowAnalize } from "./akcje";
import { Karta, BrakDanych } from "../karta";

export const dynamic = "force-dynamic";

const STATUS_OPIS: Record<string, string> = {
  pending: "czeka na płatność",
  paid: "opłacona, czeka na analizę",
  analyzing: "analiza w toku",
  completed: "zakończona",
  error: "błąd",
};

const FILTRY = [
  { klucz: "", etykieta: "wszystkie" },
  { klucz: "pending", etykieta: "czeka na płatność" },
  { klucz: "paid", etykieta: "opłacone" },
  { klucz: "analyzing", etykieta: "w toku" },
  { klucz: "completed", etykieta: "zakończone" },
  { klucz: "error", etykieta: "błędy" },
];

function kiedy(ms: number): string {
  return new Date(ms).toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" });
}

export default async function SprawyAdministracji({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = "" } = await searchParams;
  const sprawy = await pobierzSprawy({ status, limit: 100 });

  return (
    <div className="space-y-6">
      <Karta
        tytul="Sprawy"
        opis="Do stu najnowszych. Ponowienie działa dla spraw zatrzymanych — zakończonej nie nadpisujemy, bo klient ma już wynik."
      >
        <div className="flex flex-wrap gap-2 mb-5">
          {FILTRY.map((f) => (
            <Link
              key={f.klucz}
              href={f.klucz ? `/administracja/sprawy?status=${f.klucz}` : "/administracja/sprawy"}
              className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                status === f.klucz
                  ? "bg-[var(--color-brand-primary)] text-white font-semibold"
                  : "border border-[var(--color-border-default)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)]"
              }`}
            >
              {f.etykieta}
            </Link>
          ))}
        </div>

        {sprawy === null ? (
          <BrakDanych tresc="Worker nie odpowiedział na zapytanie o wykaz spraw." />
        ) : sprawy.length === 0 ? (
          <BrakDanych tresc="Brak spraw spełniających warunek." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--color-text-muted)] border-b border-[var(--color-border-subtle)]">
                  <th className="py-2 pr-4 font-semibold">Sprawa</th>
                  <th className="py-2 pr-4 font-semibold">Kategoria</th>
                  <th className="py-2 pr-4 font-semibold">Pakiet</th>
                  <th className="py-2 pr-4 font-semibold">Status</th>
                  <th className="py-2 pr-4 font-semibold">Płatność</th>
                  <th className="py-2 pr-4 font-semibold">Utworzona</th>
                  <th className="py-2 font-semibold">Działanie</th>
                </tr>
              </thead>
              <tbody>
                {sprawy.map((s) => (
                  <tr key={s.id} className="border-b border-[var(--color-border-subtle)] last:border-0">
                    <td className="py-2 pr-4 font-mono text-xs" title={s.id}>{s.id.slice(0, 8)}</td>
                    <td className="py-2 pr-4">
                      {s.kategoria}
                      {s.podtyp && <span className="text-[var(--color-text-muted)]"> · {s.podtyp}</span>}
                    </td>
                    <td className="py-2 pr-4">{s.pakiet}</td>
                    <td className="py-2 pr-4">
                      <span className={s.status === "error" ? "text-[var(--color-error)] font-semibold" : ""}>
                        {STATUS_OPIS[s.status] ?? s.status}
                      </span>
                    </td>
                    <td className="py-2 pr-4">
                      {s.oplacona
                        ? <span className="text-[var(--color-brand-primary)] font-semibold">opłacona</span>
                        : <span className="text-[var(--color-text-muted)]">brak</span>}
                    </td>
                    <td className="py-2 pr-4 text-[var(--color-text-muted)]">{kiedy(s.utworzona)}</td>
                    <td className="py-2">
                      {s.status === "completed" ? (
                        <span className="text-[var(--color-text-muted)] text-xs">—</span>
                      ) : (
                        <form action={ponowAnalize}>
                          <input type="hidden" name="sprawa" value={s.id} />
                          <button
                            type="submit"
                            className="px-3 py-1 rounded-[var(--radius-button)] border border-[var(--color-brand-primary)]/40 text-xs font-semibold text-[var(--color-brand-primary)] hover:bg-[var(--color-brand-primary)]/[0.06] transition-colors"
                          >
                            Ponów analizę
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Karta>
    </div>
  );
}
