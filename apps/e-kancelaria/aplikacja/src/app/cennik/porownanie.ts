// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Tabela porównawcza pakietów budowana z katalogu (data/plans.ts): bez ręcznie wpisanych zakresów.
import { ADDONS, BASE_PLANS, type Plan } from "@/data/plans";

export type WartoscKomorki = boolean | string;

export interface WierszPorownania {
  cecha: string;
  wartosci: Record<string, WartoscKomorki>;
}

const WSZYSTKO_Z = /^Wszystko z „(.+)”$/;
const PRZEBIEG = /przebieg/i;

/** Cechy pakietu razem z tymi, które dziedziczy przez zapis „Wszystko z „…””. */
export function cechyPakietu(plan: Plan, widziane: Set<string> = new Set([plan.id])): string[] {
  const wynik: string[] = [];
  for (const cecha of plan.features) {
    const dziedziczone = WSZYSTKO_Z.exec(cecha);
    if (!dziedziczone) {
      wynik.push(cecha);
      continue;
    }
    const bazowy = BASE_PLANS.find((p) => p.name === dziedziczone[1]);
    if (bazowy && !widziane.has(bazowy.id)) {
      widziane.add(bazowy.id);
      wynik.push(...cechyPakietu(bazowy, widziane));
    }
  }
  return wynik;
}

function przebiegiAnalizy(plan: Plan): WartoscKomorki {
  if (cechyPakietu(plan).some((c) => PRZEBIEG.test(c))) return "drugi przebieg w pakiecie";
  const dodatek = ADDONS.find((a) => plan.addonsAllowed.includes(a.id));
  return dodatek ? `dodatek ${dodatek.name}` : false;
}

export function wierszePorownania(plany: Plan[] = BASE_PLANS): WierszPorownania[] {
  const wiersze: WierszPorownania[] = [
    { cecha: "Przebiegi analizy", wartosci: Object.fromEntries(plany.map((p) => [p.id, przebiegiAnalizy(p)])) },
  ];
  const cechy: string[] = [];
  for (const plan of plany) {
    for (const cecha of plan.features) {
      if (WSZYSTKO_Z.test(cecha) || PRZEBIEG.test(cecha) || cechy.includes(cecha)) continue;
      cechy.push(cecha);
    }
  }
  const zestawy = new Map(plany.map((p) => [p.id, new Set(cechyPakietu(p))]));
  for (const cecha of cechy) {
    wiersze.push({ cecha, wartosci: Object.fromEntries(plany.map((p) => [p.id, zestawy.get(p.id)!.has(cecha)])) });
  }
  return wiersze;
}
