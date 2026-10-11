import { BASE_PLANS, PREMIUM_PLAN, ADDONS, OVERAGE, PRODUKTY_DOKUPIENIA, type Plan, type Addon } from "@/data/plans";
import { bruttoZNetto } from "@/lib/vat";

export interface PriceCalculation {
  plan: Plan;
  selectedAddons: Addon[];
  estimatedPages: number;
  estimatedMb: number;
  overagePages: number;
  overageMb: number;
  overageCost: number;
  addonsCost: number;
  totalZl: number;
  totalAmount: number; // w groszach
}

export interface FileInput {
  size: number; // bytes
}

/**
 * Pure function: oblicza całkowitą cenę na podstawie planu, dodatków i plików.
 *
 * @param planId — id pakietu (np. "standard", "pro")
 * @param addonIds — lista id addonów
 * @param files — lista plików z rozmiarami w bajtach
 * @returns pełna kalkulacja ceny z przekroczeniami limitu
 */
export function calculatePrice(
  planId: string,
  addonIds: string[],
  files: FileInput[],
): PriceCalculation {
  // Pakiet zapasowy wskazywany po identyfikatorze, nie po pozycji w tablicy:
  // dolozenie pakietu na poczatek listy po cichu zmienialo, co dostaje
  // klient z nieznanym planId. Najtanszy platny pakiet — bledne zadanie
  // nie moze zawyzyc rachunku.
  const plan = BASE_PLANS.find((p) => p.id === planId)
    ?? BASE_PLANS.find((p) => p.id === "basic")
    ?? BASE_PLANS[0];
  const selectedAddons = normalizujDodatki(addonIds)
    .map((id) => ADDONS.find((a) => a.id === id))
    .filter((a): a is Addon => Boolean(a));

  // Estymacja stron: ~2500 znaków na stronę
  const estimatedPages = files.reduce((s, f) => s + Math.ceil(f.size / 2500), 0);
  const estimatedMb = files.reduce((s, f) => s + f.size, 0) / (1024 * 1024);

  const overagePages = Math.max(0, estimatedPages - plan.docLimit.pages);
  const overageMb = Math.max(0, estimatedMb - plan.docLimit.mb);
  const overageCost =
    overagePages * OVERAGE.perExtraPage +
    Math.ceil(Math.max(0, overageMb)) * OVERAGE.perExtraMb;

  const addonsCost = selectedAddons.reduce((s, a) => s + a.price, 0);
  const totalZl = plan.price + addonsCost + overageCost;
  const totalAmount = totalZl * 100;

  return {
    plan,
    selectedAddons,
    estimatedPages,
    estimatedMb,
    overagePages,
    overageMb,
    overageCost,
    addonsCost,
    totalZl,
    totalAmount,
  };
}

/**
 * Filtruje addony dozwolone dla danego planu.
 * Używane po zmianie planu — usuwa addony które są niekompatybilne.
 */
export function filterAllowedAddons(planId: string, addonIds: string[]): string[] {
  const plan = BASE_PLANS.find((p) => p.id === planId);
  if (!plan) return addonIds;
  return addonIds.filter((a) => plan.addonsAllowed.includes(a));
}

// Lex Boost+ zawiera cały zakres Lex Boost.
const ZAWIERANE: Readonly<Record<string, string>> = { "lex-boost-plus": "lex-boost" };

export function normalizujDodatki(addonIds: readonly string[]): string[] {
  const unikalne = [...new Set(addonIds)];
  const zawarte = new Set(unikalne.map((id) => ZAWIERANE[id]).filter(Boolean));
  return unikalne.filter((id) => !zawarte.has(id));
}

/** Przełączenie dodatku w koszyku: wybór Lex Boost+ zastępuje Lex Boost i odwrotnie. */
export function przelaczDodatek(addonIds: readonly string[], id: string): string[] {
  if (addonIds.includes(id)) return addonIds.filter((a) => a !== id);
  const wykluczone = new Set([ZAWIERANE[id], ...Object.keys(ZAWIERANE).filter((k) => ZAWIERANE[k] === id)]);
  return [...addonIds.filter((a) => !wykluczone.has(a)), id];
}

/**
 * Kwota zamówienia w groszach dla kasy i webhooka: pakiet (z konsultacją) z dodatkami
 * dozwolonymi dla pakietu albo produkt dokupiony po wyniku. null = spoza cennika.
 */
export function kwotaZamowienia(planId: string, addonIds: readonly string[] = []): number | null {
  const pakiet = [...BASE_PLANS, PREMIUM_PLAN].find((p) => p.id === planId);
  if (!pakiet) {
    const produkt = PRODUKTY_DOKUPIENIA.find((p) => p.id === planId);
    return produkt && addonIds.length === 0 ? produkt.price * 100 : null;
  }
  // Ta sama reguła co kanonicznieDodatki w Workerze.
  let zl = pakiet.price;
  for (const id of normalizujDodatki(addonIds)) {
    const dodatek = ADDONS.find((a) => a.id === id);
    if (!dodatek || !pakiet.addonsAllowed.includes(id)) return null;
    zl += dodatek.price;
  }
  return zl * 100;
}

/** Kwota kasy Stripe w groszach: netto z cennika plus VAT. */
export function kwotaBruttoZamowienia(planId: string, addonIds: readonly string[] = []): number | null {
  const netto = kwotaZamowienia(planId, addonIds);
  return netto === null ? null : bruttoZNetto(netto);
}

/**
 * Ostatnia chwila (sekundy Unix, 2026-10-10 21:37:40 UTC), do której mogły powstać sesje kasy z kwotą netto:
 * przełączenie wydania „ceny-retencja” o 21:36:42 i minuta zapasu. Sesje utworzone później muszą mieć kwotę brutto.
 */
export const GRANICA_SESJI_Z_KWOTA_NETTO_S = 1_791_668_260;

/**
 * Zapłacona kwota zgodna z cennikiem: brutto (netto + VAT). Dawną kwotę netto przyjmujemy wyłącznie dla sesji Stripe
 * utworzonych do `GRANICA_SESJI_Z_KWOTA_NETTO_S` (`utworzonoS` = pole `created` sesji); bez `created` nie przyjmujemy jej.
 */
export function kwotaOplaconaZgodna(
  zaplaconoGr: number | null | undefined, planId: string, addonIds: readonly string[] = [], utworzonoS?: number | null,
): boolean {
  const netto = kwotaZamowienia(planId, addonIds);
  if (netto === null) return false;
  if (zaplaconoGr === bruttoZNetto(netto)) return true;
  return zaplaconoGr === netto && typeof utworzonoS === "number" && utworzonoS <= GRANICA_SESJI_Z_KWOTA_NETTO_S;
}

/** Nazwa pozycji na rachunku Stripe: pakiet i dodatki po nazwie z cennika. */
export function nazwaZamowienia(planId: string, addonIds: readonly string[] = []): string {
  const pakiet = [...BASE_PLANS, PREMIUM_PLAN, ...PRODUKTY_DOKUPIENIA].find((p) => p.id === planId);
  const dodatki = normalizujDodatki(addonIds).map((id) => ADDONS.find((a) => a.id === id)?.name).filter(Boolean);
  return [pakiet?.name ?? "Analiza prawna", ...dodatki].join(" + ");
}
