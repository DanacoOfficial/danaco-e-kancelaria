// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { FORMY_KONSULTACJI } from "@/data/czas-realizacji";

// Walidacja formularza terminu konsultacji (zgodna z Workerem: zamowienia.ts, handleTerminKonsultacji).

export function nazwaFormy(id: string | null): string {
  return FORMY_KONSULTACJI.find((f) => f.id === id)?.nazwa ?? id ?? "";
}

/** Poprawne, przyszłe terminy jako ISO; puste i błędne pola są pomijane. */
export function terminyDoWyslania(terminy: string[], teraz: number = Date.now()): string[] {
  return terminy
    .filter(Boolean)
    .map((t) => Date.parse(t))
    .filter((ms) => !Number.isNaN(ms) && ms > teraz)
    .map((ms) => new Date(ms).toISOString())
    .slice(0, 3);
}

/** Komunikat błędu albo null, gdy dane można wysłać. Forma pisemna nie wymaga terminu. */
export function bladFormularzaTerminu(
  dane: { terminy: string[]; forma: string; telefon: string },
  teraz: number = Date.now(),
): string | null {
  if (!FORMY_KONSULTACJI.some((f) => f.id === dane.forma)) return "Wybierz formę konsultacji.";
  if (dane.forma === "telefon" && dane.telefon.replace(/\D/g, "").length < 9) {
    return "Podaj numer telefonu do konsultacji telefonicznej.";
  }
  if (dane.forma !== "pisemna" && terminyDoWyslania(dane.terminy, teraz).length === 0) {
    return "Podaj co najmniej jeden przyszły termin rozmowy.";
  }
  return null;
}
