// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Rejestr treści „sprawa → pismo”: wzory pism i powiązania poradników z wzorami (architektura 12.10.2026).
 * Jedno źródło dla stron `/wzory`, bloków B i C w poradnikach, map witryny i testów źródeł prawnych.
 */

import type { SprawaZPismami, WzorPisma } from "./typy";
import { ODPOWIEDZ_NA_WEZWANIE, PRZYWROCENIE, SPRZECIW, ZARZUTY } from "./wzory-nakaz";
import { ODWOLANIE_OD_WYPOWIEDZENIA } from "./wzory-praca";
import { NABYCIE_SPADKU, ODRZUCENIE_SPADKU, POZEW_ALIMENTY, POZEW_ROZWOD } from "./wzory-rodzina";

export type { SprawaZPismami, WzorPisma } from "./typy";

export const WZORY: WzorPisma[] = [
  SPRZECIW,
  ZARZUTY,
  ODPOWIEDZ_NA_WEZWANIE,
  PRZYWROCENIE,
  POZEW_ALIMENTY,
  POZEW_ROZWOD,
  ODRZUCENIE_SPADKU,
  NABYCIE_SPADKU,
  ODWOLANIE_OD_WYPOWIEDZENIA,
];

export const wzorPoSlugu = (slug: string): WzorPisma | undefined => WZORY.find((w) => w.slug === slug);

export const SLUGI_WZOROW = WZORY.map((w) => w.slug);

export const SPRAWY_Z_PISMAMI: SprawaZPismami[] = [
  {
    slug: "sprzeciw-od-nakazu-zaplaty",
    pisma: ["sprzeciw-od-nakazu-zaplaty", "zarzuty-od-nakazu-zaplaty", "wniosek-o-przywrocenie-terminu"],
    wprowadzenie: "Sprzeciw możesz przygotować samodzielnie. Poniżej kroki w kolejności pisania; pełna instrukcja i wzór z objaśnieniami pól są na stronie wzoru.",
  },
  {
    slug: "wezwanie-do-zaplaty-parking-market",
    pisma: ["odpowiedz-na-wezwanie-do-zaplaty", "sprzeciw-od-nakazu-zaplaty"],
    wprowadzenie: "Odpowiedź na wezwanie możesz napisać sam. Poniżej kroki; pełna instrukcja i wzór są na stronie wzoru. Jeśli sprawa trafi do sądu i dostaniesz nakaz zapłaty, przyda się wzór sprzeciwu.",
  },
  {
    slug: "windykacja-jak-sie-bronic",
    pisma: ["odpowiedz-na-wezwanie-do-zaplaty", "sprzeciw-od-nakazu-zaplaty", "zarzuty-od-nakazu-zaplaty"],
    wprowadzenie: "Pierwszym pismem wobec windykatora jest zwykle odpowiedź na wezwanie. Poniżej kroki; pełna instrukcja i wzór są na stronie wzoru.",
  },
  {
    slug: "alimenty-jak-uzyskac",
    pisma: ["pozew-o-alimenty"],
    wprowadzenie: "Pozew o alimenty możesz przygotować samodzielnie. Poniżej kroki; pełna instrukcja i wzór z objaśnieniami pól są na stronie wzoru.",
  },
  {
    slug: "rozwod-krok-po-kroku",
    pisma: ["pozew-o-rozwod"],
    wprowadzenie: "Pozew o rozwód możesz przygotować samodzielnie. Poniżej kroki; pełna instrukcja i wzór z objaśnieniami pól są na stronie wzoru.",
  },
  {
    slug: "wypowiedzenie-umowy-o-prace",
    pisma: ["odwolanie-od-wypowiedzenia-umowy-o-prace"],
    wprowadzenie: "Odwołanie od wypowiedzenia możesz przygotować samodzielnie, ale termin wynosi tylko 21 dni od doręczenia. Poniżej kroki; pełna instrukcja i wzór z objaśnieniami pól są na stronie wzoru.",
  },
  {
    slug: "spadek-krok-po-kroku",
    pisma: ["oswiadczenie-o-odrzuceniu-spadku", "wniosek-o-stwierdzenie-nabycia-spadku"],
    wprowadzenie: "Dwa pisma, które najczęściej trzeba przygotować: odrzucenie spadku (termin sześciu miesięcy) i wniosek o stwierdzenie nabycia spadku. Poniżej kroki pierwszego; pełne instrukcje i wzory są na stronach wzorów.",
  },
];

export const sprawaZPismami = (slug: string): SprawaZPismami | undefined => SPRAWY_Z_PISMAMI.find((s) => s.slug === slug);

/** Poradniki, w których występuje dane pismo (strona wzoru → „Zobacz też”). */
export const poradnikiPisma = (wzor: WzorPisma): string[] => wzor.poradniki;

/** Wzory powiązane z kategorią stron miejskich (topics.ts) — blok „Poradnik i wzór”. */
export const WZORY_KATEGORII: Record<string, string[]> = {
  "nakaz-zaplaty": ["sprzeciw-od-nakazu-zaplaty", "zarzuty-od-nakazu-zaplaty"],
  windykacja: ["odpowiedz-na-wezwanie-do-zaplaty", "sprzeciw-od-nakazu-zaplaty"],
  alimenty: ["pozew-o-alimenty"],
  rozwod: ["pozew-o-rozwod"],
  spadki: ["oswiadczenie-o-odrzuceniu-spadku", "wniosek-o-stwierdzenie-nabycia-spadku"],
  "prawo-pracy": ["odwolanie-od-wypowiedzenia-umowy-o-prace"],
};

/** Poradnik główny dla kategorii (pierwszy z `PORADY_DLA_KATEGORII` zastępujemy jawnym wskazaniem). */
export const PORADNIK_KATEGORII: Record<string, string> = {
  "nakaz-zaplaty": "sprzeciw-od-nakazu-zaplaty",
  windykacja: "windykacja-jak-sie-bronic",
  alimenty: "alimenty-jak-uzyskac",
  rozwod: "rozwod-krok-po-kroku",
  spadki: "spadek-krok-po-kroku",
  "prawo-pracy": "wypowiedzenie-umowy-o-prace",
};

// Kontrola w czasie budowy: każdy slug wzoru w powiązaniach musi istnieć.
for (const s of SPRAWY_Z_PISMAMI) for (const p of s.pisma) if (!wzorPoSlugu(p)) throw new Error(`data/tresci: sprawa „${s.slug}” wskazuje brakujący wzór „${p}”`);
for (const l of Object.values(WZORY_KATEGORII)) for (const p of l) if (!wzorPoSlugu(p)) throw new Error(`data/tresci: kategoria wskazuje brakujący wzór „${p}”`);
