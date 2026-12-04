// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Odpowiada aplikacja/src/data/plans.ts (BASE_PLANS, PREMIUM_PLAN, ADDONS, PRODUKTY_DOKUPIENIA);
// zgodność cen pilnuje test aplikacji `oferta-zgodnosc.test.ts`. Ceny są netto; kasa Stripe pobiera brutto (+ VAT 23%).

import { bruttoZNetto } from "./produkty";

export const CENY_PAKIETOW: Record<string, number> = {
  basic: 149,
  standard: 299,
  pro: 399,
  enterprise: 449,
  "pakiet-sprawy": 549,
  "konsultacja-ekspercka": 1000,
};

export const CENY_DODATKOW: Record<string, number> = {
  "lex-boost": 99,
  "lex-boost-plus": 199,
};

export const DODATKI_PAKIETU: Record<string, readonly string[]> = {
  basic: ["lex-boost"],
  standard: ["lex-boost", "lex-boost-plus"],
  pro: ["lex-boost", "lex-boost-plus"],
  enterprise: ["lex-boost-plus"],
  "pakiet-sprawy": ["lex-boost-plus"],
  "konsultacja-ekspercka": [],
};

/** Zamówienia z linku w mailu z wynikiem: rozbudowa analizy i dodatek dokupiony. */
export const CENY_DOKUPIEN: Record<string, number> = {
  "rozbudowa-analizy": 149,
  "lex-boost": 99,
  "lex-boost-plus": 199,
};

export const NAZWY_POZYCJI: Record<string, string> = {
  basic: "Sprawdź sytuację",
  standard: "Analiza + Strategia",
  pro: "Gotowe pismo",
  enterprise: "Analiza + Orzecznictwo",
  "pakiet-sprawy": "Kompleksowa pomoc",
  "konsultacja-ekspercka": "Konsultacja ekspercka",
  "rozbudowa-analizy": "Rozbudowa analizy",
  "lex-boost": "Lex Boost",
  "lex-boost-plus": "Lex Boost+",
};

export function nazwaZamowienia(plan: string, dodatki: readonly string[] = []): string {
  const czesci = [NAZWY_POZYCJI[plan] ?? "Analiza prawna", ...kanonicznieDodatki(dodatki).map((d) => NAZWY_POZYCJI[d])];
  return czesci.filter(Boolean).join(" + ");
}

export const PAKIETY_PRIORYTETOWE: readonly string[] = ["pakiet-sprawy", "konsultacja-ekspercka"];

export const PLANY_DOZWOLONE = [
  "basic",
  "standard",
  "pro",
  "enterprise",
  "pakiet-sprawy",
  "konsultacja-ekspercka",
] as const;

export const DODATKI_DOZWOLONE: readonly string[] = ["lex-boost", "lex-boost-plus"];

export function planDozwolony(plan: unknown): plan is string {
  return typeof plan === "string" && (PLANY_DOZWOLONE as readonly string[]).includes(plan);
}

/** Produkt dokupiony po wyniku (webhook przyjmuje go obok pakietów z kreatora). */
export function produktDokupienia(plan: unknown): plan is string {
  return typeof plan === "string" && Object.prototype.hasOwnProperty.call(CENY_DOKUPIEN, plan);
}

export function dodatkiZMetadanych(wartosc: unknown): string[] {
  if (typeof wartosc !== "string" || !wartosc.trim()) return [];
  const lista = wartosc
    .split(",")
    .map((d) => d.trim())
    .filter((d) => DODATKI_DOZWOLONE.includes(d));
  return [...new Set(lista)];
}

export function czyPakiet(plan: string): boolean {
  return planDozwolony(plan);
}

/** Lex Boost+ zawiera Lex Boost: para obu to sam Lex Boost+ (ta sama reguła co normalizujDodatki witryny). */
export function kanonicznieDodatki(dodatki: readonly string[]): string[] {
  const lista = [...new Set(dodatki)];
  return lista.includes("lex-boost-plus") ? lista.filter((d) => d !== "lex-boost") : lista;
}

export function dozwoloneDodatki(plan: string, dodatki: unknown): string[] {
  const wolno = DODATKI_PAKIETU[plan] ?? [];
  const lista = Array.isArray(dodatki) ? dodatki.filter((d): d is string => typeof d === "string") : [];
  return kanonicznieDodatki(lista.filter((d) => wolno.includes(d)));
}

/** Dodatki do dokupienia po wyniku; Lex Boost+ zawiera Lex Boost. */
export function dodatkiDoDokupienia(plan: string, kupione: readonly string[]): string[] {
  const maPlus = kupione.includes("lex-boost-plus");
  return (DODATKI_PAKIETU[plan] ?? []).filter(
    (d) => !kupione.includes(d) && !(d === "lex-boost" && maPlus),
  );
}

/**
 * Kwota zamówienia w groszach albo null, gdy pakiet albo dodatek jest spoza cennika. Para Lex Boost i Lex Boost+
 * kosztuje tyle co sam Lex Boost+ (ARCH-02): bez dopłaty 99 zł za zakres zawarty w Lex Boost+.
 */
export function kwotaZamowienia(plan: string, dodatki: readonly string[] = []): number | null {
  if (!czyPakiet(plan)) return null;
  const wolno = DODATKI_PAKIETU[plan] ?? [];
  let zl = CENY_PAKIETOW[plan];
  for (const d of kanonicznieDodatki(dodatki)) {
    if (!wolno.includes(d)) return null;
    zl += CENY_DODATKOW[d];
  }
  return zl * 100;
}

export function kwotaDokupienia(rodzaj: string): number | null {
  return Object.prototype.hasOwnProperty.call(CENY_DOKUPIEN, rodzaj) ? CENY_DOKUPIEN[rodzaj] * 100 : null;
}

/**
 * Ostatnia chwila (sekundy Unix, 2026-10-10 21:37:40 UTC), do której mogły powstać sesje kasy z kwotą netto:
 * przełączenie wydania „ceny-retencja” o 21:36:42 i minuta zapasu. Sesje utworzone później muszą mieć kwotę brutto.
 */
export const GRANICA_SESJI_Z_KWOTA_NETTO_S = 1_791_668_260;

/**
 * Zapłacona kwota zgodna z cennikiem: brutto (netto + VAT). Dawną kwotę netto przyjmujemy wyłącznie dla sesji Stripe
 * utworzonych do `GRANICA_SESJI_Z_KWOTA_NETTO_S` (`utworzonoS` = pole `created` sesji); bez `created` nie przyjmujemy jej.
 * `nettoGr` null = spoza cennika.
 */
export function kwotaOplaconaZgodna(
  zaplaconoGr: number | null | undefined, nettoGr: number | null, utworzonoS?: number | null,
): boolean {
  if (nettoGr === null) return false;
  if (zaplaconoGr === bruttoZNetto(nettoGr)) return true;
  return zaplaconoGr === nettoGr && typeof utworzonoS === "number" && utworzonoS <= GRANICA_SESJI_Z_KWOTA_NETTO_S;
}
