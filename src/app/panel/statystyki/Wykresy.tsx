/**
 * Wykresy zaplecza — czysty SVG, bez biblioteki.
 *
 * Dobór świadomy: strona ładuje się i tak rzadko, a każda biblioteka wykresów
 * to kilkadziesiąt kilobajtów skryptu na witrynie, która poza tym jest lekka.
 * Wykresy są statyczne i renderowane po stronie serwera.
 */

const KOLOR = "var(--color-brand-primary)";
const KOLOR_2 = "var(--color-brand-gold)";
const SIATKA = "var(--color-border-subtle)";
const OPIS = "var(--color-text-muted)";

function skrotDnia(d: string): string {
  const [, m, dd] = d.split("-");
  return `${dd}.${m}`;
}

/** Wykres słupkowy — jedna albo dwie serie obok siebie. */
export function Slupki({
  dane,
  serie,
  wysokosc = 180,
  etykietaOsi,
}: {
  dane: Array<{ etykieta: string; wartosci: number[] }>;
  serie: string[];
  wysokosc?: number;
  etykietaOsi?: string;
}) {
  if (!dane.length) {
    return <p className="text-sm text-[var(--color-text-muted)] py-8 text-center">Brak danych.</p>;
  }
  const maks = Math.max(1, ...dane.flatMap((d) => d.wartosci));
  const szerSlupka = 100 / dane.length;
  const kolory = [KOLOR, KOLOR_2];

  return (
    <div>
      <div className="flex items-center gap-4 mb-3 flex-wrap">
        {serie.map((s, i) => (
          <span key={s} className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: kolory[i % 2] }} />
            {s}
          </span>
        ))}
        {etykietaOsi && <span className="text-xs text-[var(--color-text-muted)] ml-auto">{etykietaOsi}</span>}
      </div>
      <svg
        viewBox={`0 0 100 ${wysokosc}`}
        preserveAspectRatio="none"
        className="w-full"
        style={{ height: wysokosc }}
        role="img"
        aria-label={`Wykres słupkowy: ${serie.join(", ")}`}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((u) => (
          <line
            key={u}
            x1="0" x2="100"
            y1={wysokosc - u * (wysokosc - 22) - 18}
            y2={wysokosc - u * (wysokosc - 22) - 18}
            stroke={SIATKA} strokeWidth="0.4" vectorEffect="non-scaling-stroke"
          />
        ))}
        {dane.map((d, i) => {
          const wartosci = d.wartosci;
          const ile = wartosci.length;
          const szerJednego = (szerSlupka * 0.62) / ile;
          return wartosci.map((w, j) => {
            const h = (w / maks) * (wysokosc - 22);
            return (
              <rect
                key={`${i}-${j}`}
                x={i * szerSlupka + szerSlupka * 0.19 + j * szerJednego}
                y={wysokosc - 18 - h}
                width={szerJednego * 0.88}
                height={Math.max(h, w > 0 ? 1 : 0)}
                fill={kolory[j % 2]}
                rx="0.4"
              >
                <title>{`${d.etykieta} · ${serie[j]}: ${w}`}</title>
              </rect>
            );
          });
        })}
      </svg>
      <div className="flex justify-between mt-1.5 text-[10px]" style={{ color: OPIS }}>
        <span>{skrotDnia(dane[0].etykieta)}</span>
        {dane.length > 2 && <span>{skrotDnia(dane[Math.floor(dane.length / 2)].etykieta)}</span>}
        <span>{skrotDnia(dane[dane.length - 1].etykieta)}</span>
      </div>
      <p className="text-[10px] mt-1" style={{ color: OPIS }}>maksimum na osi: {maks}</p>
    </div>
  );
}

/** Lejek — pionowa lista etapów z udziałem procentowym względem pierwszego. */
export function Lejek({ etapy }: { etapy: Array<{ nazwa: string; wartosc: number; opis?: string }> }) {
  const baza = Math.max(1, etapy[0]?.wartosc ?? 1);
  return (
    <div className="space-y-3">
      {etapy.map((e, i) => {
        const udzial = Math.round((e.wartosc / baza) * 100);
        const spadek = i > 0 && etapy[i - 1].wartosc > 0
          ? Math.round((1 - e.wartosc / etapy[i - 1].wartosc) * 100)
          : null;
        return (
          <div key={e.nazwa}>
            <div className="flex items-baseline justify-between gap-3 mb-1">
              <span className="text-sm font-medium">{e.nazwa}</span>
              <span className="text-sm tabular-nums">
                <strong>{e.wartosc}</strong>
                <span className="text-[var(--color-text-muted)] ml-2">{udzial}%</span>
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[var(--color-bg-page)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${Math.max(udzial, e.wartosc > 0 ? 2 : 0)}%`, background: KOLOR }}
              />
            </div>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              {e.opis}
              {spadek !== null && spadek > 0 && (
                <span className="text-[var(--color-error)]"> · odpada {spadek}% z poprzedniego kroku</span>
              )}
            </p>
          </div>
        );
      })}
    </div>
  );
}

/** Kafelek z jedną liczbą. */
export function Kafelek({
  etykieta,
  wartosc,
  opis,
  ton = "zwykly",
}: {
  etykieta: string;
  wartosc: string | number;
  opis?: string;
  ton?: "zwykly" | "dobry" | "uwaga" | "zly";
}) {
  const kolor =
    ton === "dobry" ? "var(--color-brand-primary)"
    : ton === "zly" ? "var(--color-error)"
    : ton === "uwaga" ? "var(--color-warning)"
    : "var(--color-text-primary)";
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4">
      <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)] mb-1.5">{etykieta}</p>
      <p className="text-2xl font-bold font-display tabular-nums" style={{ color: kolor }}>{wartosc}</p>
      {opis && <p className="text-xs text-[var(--color-text-muted)] mt-1 leading-snug">{opis}</p>}
    </div>
  );
}
