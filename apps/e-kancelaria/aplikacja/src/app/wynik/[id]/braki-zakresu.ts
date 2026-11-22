// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Elementy zakresu pakietu z engine (services/e-kancelaria/analysis/engine/pakiety.py, słownik E) po polsku.
const NAZWY: Record<string, string> = {
  naglowek: "nagłówek sprawy",
  przebiegi: "pełny przebieg analizy",
  diagnostyka: "diagnostyka siedmiu warstw",
  cytaty: "cytaty z dokumentów",
  chronologia: "oś chronologiczna",
  podstawy: "podstawa prawna",
  rekomendacja: "rekomendacja pierwszego kroku",
  przemilczenia: "przemilczenia",
  twarde_dane: "zestawienie twardych danych",
  niespojnosci: "rejestr niespójności",
  dekonstrukcja: "dekonstrukcja stanowiska przeciwnika",
  warianty: "warianty strategii A/B/C",
  ofensywne_zarys: "środki ofensywne (zarys)",
  pismo: "pismo procesowe",
  argumenty: "argumenty procesowe",
  wlasciwy_sad: "właściwy sąd",
  orzecznictwo: "orzecznictwo z sygnaturami",
  linia: "linia orzecznicza",
  doktryna: "doktryna",
  ofensywne_pelne: "środki ofensywne (pełne)",
  dekonstrukcja_poglebiona: "pogłębiona dekonstrukcja stanowiska przeciwnika",
  krzyzowa: "analiza krzyżowa dokumentów",
  pytania_sedziego: "scenariusze pytań sędziego",
  prognoza: "prognoza wyniku",
  mapa: "mapa sprawy",
  karta: "karta kontrolna",
  taktyka: "taktyka na sali",
  kolejnosc_dowodow: "kolejność dowodów i zeznań",
  rozbudowa: "rozbudowa analizy",
  // Klucze kontroli realizacji pakietu (engine/server.py, kod niekompletny_zakres).
  drugi_przebieg: "dodatkowy przebieg analizy",
  audyt: "kontrola jakości",
};

/** Lista braków z `_meta.pakiet.braki`; wszystko poza tablicą tekstów to brak braków. */
export function brakiZakresu(wartosc: unknown): string[] {
  return Array.isArray(wartosc) ? wartosc.filter((x): x is string => typeof x === "string" && x.trim() !== "") : [];
}

export function opisBrakow(braki: readonly string[]): string {
  return braki.map((k) => NAZWY[k] ?? k.replace(/_/g, " ")).join(", ");
}
