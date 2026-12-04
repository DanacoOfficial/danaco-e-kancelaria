// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Pakiety kredytów B2B (strona dla kancelarii, panel konta); zgodność z Workerem pilnuje produkty-zgodnosc.test.ts.
import { formatKwoty } from "@/lib/produkty";

export interface PakietKredytowB2B {
  id: "b2b-starter" | "b2b-professional" | "b2b-enterprise";
  nazwa: string;
  kredyty: number;
  nettoGr: number;
  zakres: string[];
  wyrozniony: boolean;
}

/** Czas odpowiedzi na zapytanie B2B: jedno sformułowanie dla obu stron i formularza. */
export const CZAS_ODPOWIEDZI_B2B = "w ciągu 1 dnia roboczego";

const ZAKRES = ["Analizy i pisma procesowe w panelu i przez REST API", "Wyszukiwarka z asystentem bazy LEX", "Wsparcie e-mail"];

export const PAKIETY_B2B: readonly PakietKredytowB2B[] = [
  { id: "b2b-starter", nazwa: "Starter", kredyty: 5_000, nettoGr: 30_000, zakres: ["5 000 kredytów analitycznych", ...ZAKRES], wyrozniony: false },
  {
    id: "b2b-professional", nazwa: "Professional", kredyty: 25_000, nettoGr: 137_500,
    zakres: ["25 000 kredytów analitycznych", ...ZAKRES, "Niższa cena kredytu niż w pakiecie Starter"], wyrozniony: true,
  },
  {
    id: "b2b-enterprise", nazwa: "Enterprise", kredyty: 100_000, nettoGr: 450_000,
    zakres: ["100 000 kredytów analitycznych", ...ZAKRES, "Najniższa cena kredytu"], wyrozniony: false,
  },
];

export function opisCenyPakietuB2B(p: PakietKredytowB2B): string {
  return `${formatKwoty(p.nettoGr, "eur")} netto`;
}

/** Wartości pola `zakres` w POST /v1/analizy; liczba kredytów za zakres jest niejawna. */
export const ZAKRESY_ANALIZY_B2B = [
  { id: "analiza", etykieta: "Analiza sprawy" },
  { id: "pismo", etykieta: "Analiza z gotowym pismem procesowym" },
  { id: "kompleksowa", etykieta: "Analiza kompleksowa (orzecznictwo, strategia, pismo, mapa sprawy)" },
] as const;
