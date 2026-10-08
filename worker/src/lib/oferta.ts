// Odpowiada aplikacja/src/data/plans.ts (BASE_PLANS, PREMIUM_PLAN, ADDONS, PRODUKTY_DOKUPIENIA);
// zgodność cen pilnuje test aplikacji `oferta-zgodnosc.test.ts`. API zgodne z etapem 3.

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

/**
 * Lex Boost+ zawiera Lex Boost: para obu dodatków to sam Lex Boost+ w zakresie i w cenie (ARCH-02). Ta sama
 * reguła co normalizujDodatki w aplikacja/src/lib/pricing.ts (test oferta-zgodnosc); kasa witryny dodatkowo
 * odrzuca zamówienie z oboma dodatkami, zanim powstanie sesja płatności.
 */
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
