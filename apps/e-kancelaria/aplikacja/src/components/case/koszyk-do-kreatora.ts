// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { ADDONS, BASE_PLANS, PREMIUM_PLAN, type Plan } from "@/data/plans";
import type { CartState } from "@/components/form/StepCart";
import { normalizujDodatki } from "@/lib/pricing";

/** Znacznik przejścia z „Twojego Case”: otwarty kreator przejmuje koszyk po zmianie wartości. */
export const PARAMETR_KOSZYKA = "z-koszyka";

export function adresKreatoraZKoszyka(znacznik: string = Date.now().toString(36)): string {
  return `/zgloszenie?${PARAMETR_KOSZYKA}=${encodeURIComponent(znacznik)}`;
}

const PLANY: Plan[] = [...BASE_PLANS, PREMIUM_PLAN];
export const DOMYSLNY_PAKIET = "pro";
const STARE_PAKIETY: Record<string, string> = { demo: "basic" };

export function pakietIstnieje(id: string | null | undefined): id is string {
  return !!id && PLANY.some((p) => p.id === id);
}

export interface ZrodlaPakietu {
  koszyk?: string | null;
  adres?: string | null;
  zapisany?: string | null;
}

/** Kolejność: „Twoja sprawa” (koszyk czatu), jawne ?pakiet= (demo → basic), zapis sesji, pakiet domyślny. */
export function pakietStartowy({ koszyk, adres, zapisany }: ZrodlaPakietu): string {
  if (pakietIstnieje(koszyk)) return koszyk;
  const zAdresu = adres ? STARE_PAKIETY[adres] ?? adres : null;
  if (pakietIstnieje(zAdresu)) return zAdresu;
  if (pakietIstnieje(zapisany)) return zapisany;
  return DOMYSLNY_PAKIET;
}

/** Dodatki niedozwolone w pakiecie i nieznane identyfikatory odpadają. */
export function koszykStartowy(planId: string, dodatki: readonly string[]): CartState {
  const plan = PLANY.find((p) => p.id === planId) ?? PLANY.find((p) => p.id === DOMYSLNY_PAKIET)!;
  const addons = normalizujDodatki(dodatki.filter(
    (id) => plan.addonsAllowed.includes(id) && ADDONS.some((a) => a.id === id),
  ));
  const totalZl = plan.price + addons.reduce((suma, id) => suma + (ADDONS.find((a) => a.id === id)?.price ?? 0), 0);
  return { planId: plan.id, addons, totalZl, totalAmount: totalZl * 100 };
}
