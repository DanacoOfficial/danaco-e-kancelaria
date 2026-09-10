"use client";

import { Scale } from "lucide-react";

/**
 * Zastrzeżenie o granicy usługi.
 *
 * Do 05.09.2026 stało w `text-xs` i w kolorze `--color-text-muted`, czyli SŁABIEJ
 * niż treść, której dotyczy (`text-sm`, `--color-text-primary`). Specyfikacja
 * (§ 3) wymaga „tego samego stopnia pisma co treść omówienia", a etap E3 zgłosił
 * to jako osobną prośbę (§ 5.1), której nikt nie wykonał — E1 zamknął się cztery
 * minuty wcześniej.
 *
 * Dlatego tu: ten sam `text-sm`, `font-medium`, kolor drugorzędny (nie wygaszony),
 * własna ramka i ikona. Nie jest to ozdoba — reguła U5 mówi, że model USTALA STAN
 * PRAWNY, a nie stosuje prawa do sprawy czytelnika, i czytelnik musi to wiedzieć
 * z tego samego rzutu oka, którym czyta omówienie.
 */
export default function Zastrzezenie({
  tresc = "To nie jest porada prawna.",
  rozwiniete = true,
}: {
  tresc?: string;
  rozwiniete?: boolean;
}) {
  return (
    <div
      role="note"
      className="mt-4 flex items-start gap-2.5 rounded-[var(--radius-card)] border border-[var(--color-brand-gold)]/45 bg-[var(--color-brand-gold)]/[0.07] px-4 py-3"
    >
      <Scale
        size={17}
        className="mt-0.5 shrink-0 text-[var(--color-brand-gold)]"
        aria-hidden="true"
      />
      <p className="text-sm font-medium leading-relaxed text-[var(--color-text-secondary)]">
        <span className="text-[var(--color-text-primary)]">{tresc}</span>
        {rozwiniete && (
          <>
            {" "}
            Wyszukiwarka ustala <strong className="font-semibold">stan prawny</strong> — co
            stanowią przepisy i jak orzekają sądy. Nie stosuje prawa do Twojej sytuacji, nie
            ocenia szans i nie liczy terminów dla Twojej sprawy. To robi dopiero płatna analiza.
          </>
        )}
      </p>
    </div>
  );
}
