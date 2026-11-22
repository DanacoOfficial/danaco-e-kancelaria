// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Powiązania treści: orzeczenia i poradniki, do których prowadzą strony usług i poradniki. GSC 07.10.2026: cztery
 * precedensy miały po dwa łącza wejściowe i od maja są „zeskanowane, niezindeksowane”. Dobór według przedmiotu
 * orzeczenia (`category`, `relatedRegulations`).
 */

import { precedensyBySlug } from "@/data/precedensy";
import { PORADY } from "@/data/porady";
import { topics } from "@/data/topics";

/** Kategoria strony usługi (topics.ts) → orzeczenia omawiające tę samą instytucję prawną. */
export const PRECEDENSY_KATEGORII: Record<string, string[]> = {
  rozwod: ["rozwod-bez-orzekania-o-winie-linia-orzecznicza"],
  alimenty: ["rozwod-bez-orzekania-o-winie-linia-orzecznicza"],
  "nakaz-zaplaty": ["klauzule-abuzywne-umowy-kredytowe-linia-tsue-sn", "iii-czp-45-19-prowizja-wczesniejsza-splata-kredytu"],
  windykacja: ["iii-czp-45-19-prowizja-wczesniejsza-splata-kredytu", "klauzule-abuzywne-umowy-kredytowe-linia-tsue-sn"],
  "pisma-procesowe": ["reczkowicz-polska-etpc-neo-krs", "klauzule-abuzywne-umowy-kredytowe-linia-tsue-sn"],
};

/** Poradnik → orzeczenia z tej samej dziedziny. */
export const PRECEDENSY_PORADNIKA: Record<string, string[]> = {
  "analiza-umowy-online": ["klauzule-abuzywne-umowy-kredytowe-linia-tsue-sn", "iii-czp-45-19-prowizja-wczesniejsza-splata-kredytu"],
  "reklamacja-konsumenta": ["klauzule-abuzywne-umowy-kredytowe-linia-tsue-sn"],
  "rozwod-krok-po-kroku": ["rozwod-bez-orzekania-o-winie-linia-orzecznicza"],
  "alimenty-jak-uzyskac": ["rozwod-bez-orzekania-o-winie-linia-orzecznicza"],
  "sprzeciw-od-nakazu-zaplaty": ["klauzule-abuzywne-umowy-kredytowe-linia-tsue-sn", "iii-czp-45-19-prowizja-wczesniejsza-splata-kredytu"],
  "windykacja-jak-sie-bronic": ["iii-czp-45-19-prowizja-wczesniejsza-splata-kredytu"],
  "upadlosc-konsumencka": ["iii-czp-45-19-prowizja-wczesniejsza-splata-kredytu"],
};

/** Poradnik → inne poradniki z tej samej sytuacji życiowej. */
export const PORADY_POWIAZANE: Record<string, string[]> = {
  "windykacja-jak-sie-bronic": ["upadlosc-konsumencka", "egzekucja-komornicza-w-pigulce"],
  "egzekucja-komornicza-w-pigulce": ["upadlosc-konsumencka", "windykacja-jak-sie-bronic"],
  "sprzeciw-od-nakazu-zaplaty": ["upadlosc-konsumencka", "e-sad-elektroniczny-nakaz-zaplaty"],
  "upadlosc-konsumencka": ["egzekucja-komornicza-w-pigulce", "windykacja-jak-sie-bronic"],
  "mandat-za-przekroczenie-predkosci": ["kontrola-drogowa-prawa-kierowcy", "odszkodowanie-za-wypadek"],
  "kontrola-drogowa-prawa-kierowcy": ["mandat-za-przekroczenie-predkosci", "odszkodowanie-za-wypadek"],
  "odszkodowanie-za-wypadek": ["kontrola-drogowa-prawa-kierowcy", "reklamacja-konsumenta"],
  "reklamacja-konsumenta": ["analiza-umowy-online", "odszkodowanie-za-wypadek"],
  "analiza-umowy-online": ["reklamacja-konsumenta", "upadlosc-konsumencka"],
  "wezwanie-do-zaplaty-parking-market": ["mandat-za-przekroczenie-predkosci", "windykacja-jak-sie-bronic"],
  "spadek-krok-po-kroku": ["sprawa-spadkowa-polsko-niemiecka-2026"],
  "sprawa-spadkowa-polsko-niemiecka-2026": ["spadek-krok-po-kroku"],
};

export type Odsylacz = { href: string; tytul: string; opis?: string };

const porada = (slug: string): Odsylacz => {
  const p = PORADY.find((x) => x.slug === slug);
  if (!p) throw new Error(`data/powiazania-tresci.ts: brak poradnika „${slug}” w data/porady.ts`);
  return { href: `/porady/${p.slug}`, tytul: p.tytul };
};

const precedens = (slug: string): Odsylacz => {
  const p = precedensyBySlug[slug];
  if (!p) throw new Error(`data/powiazania-tresci.ts: brak orzeczenia „${slug}” w data/precedensy.ts`);
  return { href: `/precedensy/${p.slug}`, tytul: p.title, opis: `${p.court}, ${p.signature}` };
};

export const precedensyKategorii = (kategoria: string): Odsylacz[] => (PRECEDENSY_KATEGORII[kategoria] ?? []).map(precedens);
export const precedensyPoradnika = (slug: string): Odsylacz[] => (PRECEDENSY_PORADNIKA[slug] ?? []).map(precedens);
export const poradyPowiazane = (slug: string): Odsylacz[] => (PORADY_POWIAZANE[slug] ?? []).map(porada);

/** Odwrotny kierunek dla strony orzeczenia: poradniki, które się na nie powołują. */
export const poradnikiPrecedensu = (slug: string): Odsylacz[] =>
  Object.entries(PRECEDENSY_PORADNIKA).filter(([, l]) => l.includes(slug)).map(([s]) => porada(s));

// Kontrola w czasie budowy: każdy wpis musi wskazywać istniejący poradnik, orzeczenie i kategorię.
for (const l of [...Object.values(PRECEDENSY_KATEGORII), ...Object.values(PRECEDENSY_PORADNIKA)]) l.forEach(precedens);
for (const [k, l] of Object.entries(PORADY_POWIAZANE)) [k, ...l].forEach(porada);
for (const k of [...Object.keys(PRECEDENSY_PORADNIKA)]) porada(k);
for (const k of Object.keys(PRECEDENSY_KATEGORII)) {
  if (!topics.some((t) => t.slug === k)) throw new Error(`data/powiazania-tresci.ts: brak kategorii „${k}” w topics.ts`);
}
