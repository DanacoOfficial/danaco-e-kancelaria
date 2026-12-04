// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Typy treści poradnikowych: wzory pism i bloki „jak przygotować pismo” w poradnikach.
 *
 * Zasada (K1 z architektury 12.10.2026): poradnik sprawy ma część A (problem), B (jak przygotować pismo samodzielnie)
 * i C (przykładowy wzór); pełna instrukcja i wzór z objaśnieniami leżą pod `/wzory/<pismo>`.
 * Wzór jest ogólny, z danymi fikcyjnymi i polami do uzupełnienia; nie jest pismem w sprawie czytelnika.
 */

export interface KrokPisma {
  tytul: string;
  opis: string;
  /** Identyfikatory z `zrodla.ts`; każdy „art. N” w opisie musi mieć tu źródło. */
  zrodla?: string[];
}

export interface PolePisma {
  /** Numer pola; w tekście wzoru zapis `{n|etykieta}`. */
  n: number;
  nazwa: string;
  objasnienie: string;
  zrodla?: string[];
}

export type StylWiersza = "prawo" | "srodek" | "lewo" | "wciecie";

export interface WierszWzoru {
  /** Tekst z polami `{n|etykieta}`. */
  tekst: string;
  styl?: StylWiersza;
}

export interface WzorPisma {
  slug: string;
  nazwa: string;
  /** Faza wdrożenia (1 pilotaż, 2 rodzina i spadki). */
  faza: 1 | 2 | 3;
  h1: string;
  title: string;
  meta: string;
  lead: string;
  /** Parametry kreatora `/zgloszenie?topic=…&podtyp=…` (jak w `landing-pomoc.ts`). */
  topic: string;
  podtyp: string;
  /** Slug strony `/pomoc/<temat>` jako ścieżka do usługi. */
  pomoc: string;
  /** Poradniki sprawy, w których to pismo występuje (pierwszy = główny). */
  poradniki: string[];
  /** Karta: kto, do kogo, termin, opłata, forma. */
  karta: { etykieta: string; wartosc: string; zrodla?: string[] }[];
  kroki: KrokPisma[];
  wzor: WierszWzoru[];
  pola: PolePisma[];
  /** Ile pierwszych wierszy wzoru pokazuje poradnik (0 = cały wzór). */
  fragment: number;
  bledy: { tekst: string; zrodla?: string[] }[];
  coDalej: { tekst: string; zrodla?: string[] }[];
  /** Czego ten wzór nie zrobi za czytelnika (poza listą wspólną). */
  nieZrobi: string[];
  faq: { q: string; a: string; zrodla?: string[] }[];
  /** Wszystkie źródła strony (suma z kroków, karty, pól, błędów, FAQ). */
  zrodla: string[];
}

/** Sprawa (poradnik), której część B i C pochodzi z rejestru wzorów. */
export interface SprawaZPismami {
  slug: string;
  /** Wzory w kolejności ważności; pierwszy jest rozwijany w części B i C. */
  pisma: string[];
  /** Zdanie wprowadzające część B. */
  wprowadzenie: string;
}
