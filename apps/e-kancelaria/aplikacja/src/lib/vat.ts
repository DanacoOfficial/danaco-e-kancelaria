// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Ceny katalogu są netto; koszyk pokazuje VAT i brutto, kasa pobiera brutto.

export const STAWKA_VAT_PROC = 23;

export interface RozbicieVat {
  nettoGr: number;
  vatGr: number;
  bruttoGr: number;
}

export function bruttoZNetto(nettoGr: number): number {
  return Math.round(nettoGr * (100 + STAWKA_VAT_PROC) / 100);
}

export function rozbicieVat(nettoGr: number): RozbicieVat {
  const bruttoGr = bruttoZNetto(nettoGr);
  return { nettoGr, vatGr: bruttoGr - nettoGr, bruttoGr };
}

/** Kwota z groszami do koszyka: „149,00 zł”, „1 230,00 zł”, „4,92 €”. */
export function kwotaZGroszami(kwotaGr: number, waluta: "pln" | "eur" = "pln"): string {
  const [calosc, grosze] = (kwotaGr / 100).toFixed(2).split(".");
  return `${calosc.replace(/\B(?=(\d{3})+(?!\d))/g, " ")},${grosze} ${waluta === "eur" ? "€" : "zł"}`;
}
