// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Plany konta i pakiety kredytów analitycznych zgodne z Workerem (test plany-konta.test.ts). Ceny netto w euro
// (kurs NBP 196/A/NBP/2026, w górę do pełnych euro); VAT 23% dolicza Worker.

export interface PlanKontaNaStronie {
  id: "bezplatne" | "konto-podstawowe" | "konto-premium" | "konto-kancelaria";
  nazwa: string;
  przestrzenMb: number;
  zapytanAiTydzien: number;
  /** Cena netto za miesiąc w centach euro; 0 = konto bezpłatne. */
  nettoMiesiecznieGr: number;
  /** Okres płatności w miesiącach: Konto Podstawowe wyłącznie rocznie, Premium i Kancelaria miesięcznie. */
  okresMiesiecy: 1 | 12 | null;
  cechy: string[];
}

export const PLANY_KONTA: readonly PlanKontaNaStronie[] = [
  {
    id: "bezplatne", nazwa: "Konto bezpłatne", przestrzenMb: 20, zapytanAiTydzien: 0, nettoMiesiecznieGr: 0, okresMiesiecy: null,
    cechy: [
      "Przestrzeń na pliki 20 MB", "Repozytorium bazy LEX bez opłat", "Wyszukiwarka z asystentem w ramach dokupionych zapytań i kredytów",
      "Zamówienia, analizy i pisma w jednym miejscu",
    ],
  },
  {
    id: "konto-podstawowe", nazwa: "Konto Podstawowe", przestrzenMb: 50, zapytanAiTydzien: 3, nettoMiesiecznieGr: 400, okresMiesiecy: 12,
    cechy: ["Przestrzeń na pliki 50 MB", "3 zapytania tygodniowo do wyszukiwarki z asystentem bazy LEX", "Repozytorium bazy LEX bez opłat"],
  },
  {
    id: "konto-premium", nazwa: "Konto Premium", przestrzenMb: 250, zapytanAiTydzien: 10, nettoMiesiecznieGr: 1_200, okresMiesiecy: 1,
    cechy: ["Przestrzeń na pliki 250 MB", "10 zapytań tygodniowo do wyszukiwarki z asystentem bazy LEX", "Repozytorium bazy LEX bez opłat"],
  },
  {
    id: "konto-kancelaria", nazwa: "Konto Kancelaria", przestrzenMb: 1024, zapytanAiTydzien: 40, nettoMiesiecznieGr: 6_000, okresMiesiecy: 1,
    cechy: ["Przestrzeń na pliki 1 GB", "40 zapytań tygodniowo do wyszukiwarki z asystentem bazy LEX", "Repozytorium bazy LEX i wyszukiwarka z asystentem"],
  },
];

export interface PakietKredytow {
  id: "kredyty-zapytanie" | "kredyty-100" | "kredyty-200";
  nazwa: string;
  /** Cena netto w centach euro. */
  nettoGr: number;
  opis: string;
}

/** Waluta planów konta i kredytów (rozliczenie w EUR jak abonamenty B2B). */
export const WALUTA_KONTA = "eur" as const;

export const PAKIETY_KREDYTOW: readonly PakietKredytow[] = [
  { id: "kredyty-zapytanie", nazwa: "Zapytanie jednorazowe", nettoGr: 200, opis: "1 zapytanie do wyszukiwarki z asystentem bazy LEX" },
  { id: "kredyty-100", nazwa: "100 kredytów analitycznych", nettoGr: 600, opis: "100 kredytów do wyszukiwarki z asystentem bazy LEX" },
  { id: "kredyty-200", nazwa: "200 kredytów analitycznych", nettoGr: 1_200, opis: "200 kredytów do wyszukiwarki z asystentem bazy LEX" },
];

const euro = (gr: number) => `${gr % 100 === 0 ? String(gr / 100) : (gr / 100).toFixed(2).replace(".", ",")} €`;

/** Opis ceny planu na stronie: netto miesięcznie, a dla płatności rocznej także kwota roczna. */
export function opisCenyPlanu(p: PlanKontaNaStronie): string {
  if (!p.nettoMiesiecznieGr) return "0 €";
  const miesiecznie = `${euro(p.nettoMiesiecznieGr)} netto / miesiąc`;
  return p.okresMiesiecy === 12
    ? `${miesiecznie}, płatne rocznie: ${euro(p.nettoMiesiecznieGr * 12)} netto / rok`
    : miesiecznie;
}

/** Opis ceny pakietu kredytów na stronie: kwota netto. */
export function opisCenyKredytow(k: PakietKredytow): string {
  return `${euro(k.nettoGr)} netto`;
}
