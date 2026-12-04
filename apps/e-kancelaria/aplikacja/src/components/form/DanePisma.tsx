// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import type { BledyDanychPisma, FormularzDanePisma, PoleDanychPisma } from "@/lib/dane-pisma";

interface DanePismaProps {
  wartosci: FormularzDanePisma;
  onZmiana: (pole: PoleDanychPisma, wartosc: string) => void;
  bledy: BledyDanychPisma;
  /** Prefiks identyfikatorów pól — formularz występuje w kreatorze i na stronie wyniku. */
  idPrefiks?: string;
}

interface Pole {
  klucz: PoleDanychPisma;
  etykieta: string;
  autoComplete?: string;
  inputMode?: "numeric" | "text";
  placeholder: string;
  maxLength: number;
  szerokie?: boolean;
}

const POLA_KLIENTA: Pole[] = [
  { klucz: "imieNazwisko", etykieta: "Imię i nazwisko", autoComplete: "name", placeholder: "Jan Kowalski", maxLength: 120, szerokie: true },
  { klucz: "adres", etykieta: "Adres (ulica i numer)", autoComplete: "address-line1", placeholder: "ul. Długa 5/7", maxLength: 120, szerokie: true },
  { klucz: "kodPocztowy", etykieta: "Kod pocztowy", autoComplete: "postal-code", inputMode: "numeric", placeholder: "00-001", maxLength: 6 },
  { klucz: "miejscowosc", etykieta: "Miejscowość", autoComplete: "address-level2", placeholder: "Warszawa", maxLength: 80 },
  { klucz: "pesel", etykieta: "PESEL (opcjonalnie)", autoComplete: "off", inputMode: "numeric", placeholder: "11 cyfr", maxLength: 14, szerokie: true },
];

const POLA_PRZECIWNEJ: Pole[] = [
  { klucz: "przeciwnaNazwa", etykieta: "Nazwa strony przeciwnej (firma albo imię i nazwisko)", placeholder: "np. Kredyt-Pol Sp. z o.o.", maxLength: 200, szerokie: true },
  { klucz: "przeciwnaAdres", etykieta: "Adres strony przeciwnej", placeholder: "ulica, numer, kod pocztowy, miejscowość", maxLength: 200, szerokie: true },
  { klucz: "sygnatura", etykieta: "Sygnatura akt (jeśli znasz)", placeholder: "np. VI Nc-e 1234567/26", maxLength: 60, szerokie: true },
];

const KLASA_POLA =
  "w-full px-4 py-3 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-surface)] focus:outline-none";

function Pola({ pola, p }: { pola: Pole[]; p: DanePismaProps }) {
  const prefiks = p.idPrefiks ?? "dane-pisma";
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {pola.map((pole) => {
        const id = `${prefiks}-${pole.klucz}`;
        const blad = p.bledy[pole.klucz];
        return (
          <div key={pole.klucz} className={pole.szerokie ? "sm:col-span-2" : ""}>
            <label htmlFor={id} className="block text-sm font-medium mb-1.5">{pole.etykieta}</label>
            <input
              id={id}
              type="text"
              value={p.wartosci[pole.klucz]}
              onChange={(e) => p.onZmiana(pole.klucz, e.target.value)}
              autoComplete={pole.autoComplete ?? "off"}
              inputMode={pole.inputMode}
              placeholder={pole.placeholder}
              maxLength={pole.maxLength}
              aria-invalid={blad ? true : undefined}
              aria-describedby={blad ? `${id}-blad` : undefined}
              className={`${KLASA_POLA} ${blad ? "border-[var(--color-error)]" : "border-[var(--color-border-default)] focus:border-[var(--color-brand-primary)]"}`}
            />
            {blad && <p id={`${id}-blad`} className="text-xs text-[var(--color-error)] mt-1">{blad}</p>}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Dane stron do komparycji pisma procesowego: wszystko dobrowolne. Wypełnione pola trafiają do pisma
 * zamiast nawiasów kwadratowych. PESEL idzie wyłącznie do pliku PDF pisma, nie do modelu AI.
 */
export default function DanePisma(p: DanePismaProps) {
  return (
    <div className="space-y-6">
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold mb-1">Twoje dane w piśmie</legend>
        <Pola pola={POLA_KLIENTA} p={p} />
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold mb-1">Strona przeciwna i sprawa</legend>
        <Pola pola={POLA_PRZECIWNEJ} p={p} />
      </fieldset>
      <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
        Podajesz je dobrowolnie i tylko po to, by komparycja pisma i nagłówek raportu były wypełnione zamiast nawiasów
        do uzupełnienia. Imię, adres, dane strony przeciwnej i sygnatura trafiają do analizy; PESEL trafia wyłącznie do
        pliku PDF z pismem — nie do dostawcy usług przetwarzania danych. Usuwamy je razem ze sprawą, gdy usuniesz konto (
        <a
          href="/polityka-prywatnosci"
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-[var(--color-text-link)] hover:text-[var(--color-text-link-hover)]"
        >
          Polityka prywatności
        </a>
        ).
      </p>
    </div>
  );
}
