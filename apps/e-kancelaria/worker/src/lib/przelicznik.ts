// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Wewnętrzny przelicznik kredytów, niejawny dla klienta (nie trafia do API ani na stronę).
// Rachunek kosztu i marży: marketing/cennik-b2b-kredytowy-20261008/.

export type Czynnosc = "analiza" | "pismo" | "analiza-kompleksowa" | "zapytanie" | "rozmowa" | "przestrzen-gb-miesiac";

export type RodzajKonta = "b2b" | "prywatne";

const KREDYTY_CZYNNOSCI: Readonly<Record<RodzajKonta, Readonly<Record<Czynnosc, number>>>> = {
  b2b: {
    analiza: 2_500,
    pismo: 5_000,
    "analiza-kompleksowa": 10_000,
    zapytanie: 25,
    rozmowa: 200,
    "przestrzen-gb-miesiac": 400,
  },
  // Konto prywatne (decyzja właściciela z 08.10.2026): rozmowa LEX za 25 kredytów jak zapytanie.
  prywatne: {
    analiza: 2_500,
    pismo: 5_000,
    "analiza-kompleksowa": 10_000,
    zapytanie: 25,
    rozmowa: 25,
    "przestrzen-gb-miesiac": 400,
  },
};

export function kredytyCzynnosci(czynnosc: Czynnosc, konto: RodzajKonta = "b2b"): number {
  return KREDYTY_CZYNNOSCI[konto][czynnosc];
}

export const ZAKRESY_ANALIZY = {
  analiza: { czynnosc: "analiza", plan: "basic" },
  pismo: { czynnosc: "pismo", plan: "pro" },
  kompleksowa: { czynnosc: "analiza-kompleksowa", plan: "pakiet-sprawy" },
} as const satisfies Record<string, { czynnosc: Czynnosc; plan: string }>;

export type ZakresAnalizy = keyof typeof ZAKRESY_ANALIZY;

/** Zakres z żądania: brak wartości to analiza podstawowa, wartość nieznana to null. */
export function zakresAnalizy(wartosc: unknown): ZakresAnalizy | null {
  if (wartosc === undefined || wartosc === null || wartosc === "") return "analiza";
  return typeof wartosc === "string" && Object.prototype.hasOwnProperty.call(ZAKRESY_ANALIZY, wartosc)
    ? wartosc as ZakresAnalizy
    : null;
}

export function czynnoscZapytania(trasa: string | null | undefined): Czynnosc {
  return typeof trasa === "string" && trasa.startsWith("rozmowa") ? "rozmowa" : "zapytanie";
}
