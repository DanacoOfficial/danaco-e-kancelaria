// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { categories } from "@/data/categories";

/** Adres Workera widziany z przeglądarki. */
export const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export type GrupaProduktu = "b2b" | "rodzinny" | "lexarena" | "vip" | "konto" | "kredyty";

/** Produkty z automatyczną ścieżką zakupu (identyfikatory Workera). */
export const GRUPY_PRODUKTOW: Readonly<Record<string, GrupaProduktu>> = {
  "b2b-starter": "b2b",
  "b2b-professional": "b2b",
  "b2b-enterprise": "b2b",
  "pakiet-rodzinny": "rodzinny",
  "lexarena-solo": "lexarena",
  "lexarena-live": "lexarena",
  "lexarena-premium": "lexarena",
  "analiza-vip": "vip",
  "konto-podstawowe": "konto",
  "konto-premium": "konto",
  "konto-kancelaria": "konto",
  "kredyty-zapytanie": "kredyty",
  "kredyty-100": "kredyty",
  "kredyty-200": "kredyty",
};

/** Kategorie przyjmowane przez Workera (VALID_CATEGORIES). */
export const KATEGORIE_WORKERA = [
  "pismo-sad", "umowa-podpis", "sprawa-umowa", "rozwod", "windykacja",
  "wyrok-odwolanie", "podejrzany", "praca", "firma", "spadek", "konsument", "inne",
] as const;

export const KATEGORIE_ZAMOWIEN = categories
  .filter((k) => (KATEGORIE_WORKERA as readonly string[]).includes(k.id))
  .map((k) => ({ id: k.id, etykieta: k.label }));

/** LexArena przyjmuje wszystkie rodzaje spraw, także karne (rejestr § 14 pkt 1, Z-3). */
export const KATEGORIE_LEXARENY = KATEGORIE_ZAMOWIEN;

export interface OfertaProduktu {
  id: string;
  nazwa: string;
  rodzaj: "abonament" | "jednorazowy";
  dostepny: boolean;
  kwotaGr: number | null;
  waluta: "pln" | "eur";
  cenaWczesnaGr: number | null;
  /** Cena netto za okres płatności; kwotaGr jest ceną brutto. */
  cenaNettoGr?: number | null;
  /** Abonament: okres płatności w miesiącach (1 albo 12). */
  okresMiesiecy?: number | null;
  /** Zakup tylko z zalogowanego konta (plan konta, kredyty). */
  wymagaKonta?: boolean;
}

/** Okres płatności abonamentu do opisu ceny: „miesiąc” albo „rok”. */
export function okresPlatnosci(okresMiesiecy: number | null | undefined): "miesiąc" | "rok" {
  return okresMiesiecy === 12 ? "rok" : "miesiąc";
}

/** Cena netto jak na stronie (za okres przy abonamencie). */
export function opisCenyNetto(nettoGr: number, waluta: "pln" | "eur", okresMiesiecy: number | null | undefined): string {
  const kwota = `${formatKwoty(nettoGr, waluta)} netto`;
  return okresMiesiecy ? `${kwota} / ${okresPlatnosci(okresMiesiecy)}` : kwota;
}

/** Kwota w groszach/centach zapisana jak na stronie: „799 zł”, „1 499 zł”, „49 €”. */
export function formatKwoty(kwotaGr: number, waluta: "pln" | "eur"): string {
  const liczba = kwotaGr / 100;
  const tekst = Number.isInteger(liczba)
    ? String(liczba).replace(/\B(?=(\d{3})+(?!\d))/g, " ")
    : liczba.toFixed(2).replace(".", ",");
  return `${tekst} ${waluta === "eur" ? "€" : "zł"}`;
}

let oferta: Promise<Record<string, OfertaProduktu>> | null = null;

/** Oferta z Workera, pamiętana do końca życia strony. */
export function pobierzOferte(): Promise<Record<string, OfertaProduktu>> {
  if (!oferta) {
    oferta = fetch(`${WORKER_URL}/oferta/produkty`, { credentials: "omit" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`oferta ${res.status}`);
        const d = (await res.json()) as { produkty: OfertaProduktu[] };
        return Object.fromEntries(d.produkty.map((p) => [p.id, p]));
      })
      .catch((err) => {
        oferta = null;
        throw err;
      });
  }
  return oferta;
}
