import { BASE_PLANS, ADDONS, OVERAGE, type Plan, type Addon } from "@/data/plans";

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
  const selectedAddons = addonIds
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
