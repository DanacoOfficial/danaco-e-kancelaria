import { pobierzSprzedaz } from "@/lib/statystyki";
import { Karta, Wykaz, BrakDanych } from "../karta";

export const dynamic = "force-dynamic";

const STATUS_OPIS: Record<string, string> = {
  pending: "czeka na płatność",
  paid: "opłacona, analiza w toku",
  analyzing: "analiza w toku",
  completed: "zakończona",
  error: "błąd",
};

function kiedy(ms: number): string {
  return new Date(ms).toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" });
}

export default async function SprawyAdministracji() {
  const sprzedaz = await pobierzSprzedaz();

  return (
    <div className="space-y-6">
      <Karta tytul="Ostatnie sprawy" opis="Piętnaście najnowszych. Identyfikator skrócony — pełny jest tylko w bazie.">
        {sprzedaz?.ostatnie?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--color-text-muted)] border-b border-[var(--color-border-subtle)]">
                  <th className="py-2 pr-4 font-semibold">Sprawa</th>
                  <th className="py-2 pr-4 font-semibold">Kategoria</th>
                  <th className="py-2 pr-4 font-semibold">Pakiet</th>
                  <th className="py-2 pr-4 font-semibold">Status</th>
                  <th className="py-2 pr-4 font-semibold">Płatność</th>
                  <th className="py-2 font-semibold">Utworzona</th>
                </tr>
              </thead>
              <tbody>
                {sprzedaz.ostatnie.map((s) => (
                  <tr key={s.id} className="border-b border-[var(--color-border-subtle)] last:border-0">
                    <td className="py-2 pr-4 font-mono text-xs">{s.id}</td>
                    <td className="py-2 pr-4">{s.category}</td>
                    <td className="py-2 pr-4">{s.plan}</td>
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
                    <td className="py-2 text-[var(--color-text-muted)]">{kiedy(s.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <BrakDanych tresc="Brak spraw w bazie." />
        )}
      </Karta>

      <div className="grid md:grid-cols-2 gap-6">
        <Karta tytul="Wg pakietu">
          <Wykaz dane={sprzedaz?.wgPakietu ?? {}} pusty="Brak spraw." />
        </Karta>
        <Karta tytul="Wg statusu">
          <Wykaz dane={sprzedaz?.wgStatusu ?? {}} pusty="Brak spraw." />
        </Karta>
      </div>
    </div>
  );
}
