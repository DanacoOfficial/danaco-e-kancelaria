import type { PraktykaArtykulu, PraktykaKodeksu } from "./typ";
import { PRAKTYKA as KC } from "./kodeks-cywilny";
import { PRAKTYKA as KPC } from "./kodeks-postepowania-cywilnego";
import { PRAKTYKA as KK } from "./kodeks-karny";
import { PRAKTYKA as KP } from "./kodeks-pracy";
import { PRAKTYKA as KRO } from "./kodeks-rodzinny-i-opiekunczy";
import { PRAKTYKA as KPA } from "./kodeks-postepowania-administracyjnego";

export const PRAKTYKA_PRZEPISOW: Record<string, PraktykaKodeksu> = {
  "kodeks-cywilny": KC,
  "kodeks-postepowania-cywilnego": KPC,
  "kodeks-karny": KK,
  "kodeks-pracy": KP,
  "kodeks-rodzinny-i-opiekunczy": KRO,
  "kodeks-postepowania-administracyjnego": KPA,
};

export function praktykaArtykulu(akt: string, numer: string): PraktykaArtykulu | undefined {
  return PRAKTYKA_PRZEPISOW[akt]?.[numer];
}
