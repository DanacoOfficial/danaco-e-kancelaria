// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { ZrodlaArtykulu, ZrodlaKodeksu } from "./typ";
import { ZRODLA as KC } from "./kodeks-cywilny";
import { ZRODLA as KPC } from "./kodeks-postepowania-cywilnego";
import { ZRODLA as KK } from "./kodeks-karny";
import { ZRODLA as KP } from "./kodeks-pracy";
import { ZRODLA as KRO } from "./kodeks-rodzinny-i-opiekunczy";
import { ZRODLA as KPA } from "./kodeks-postepowania-administracyjnego";

/** Klucz: slug aktu z AKTY_PRZEPISOW. */
export const ZRODLA_PRZEPISOW: Record<string, ZrodlaKodeksu> = {
  "kodeks-cywilny": KC,
  "kodeks-postepowania-cywilnego": KPC,
  "kodeks-karny": KK,
  "kodeks-pracy": KP,
  "kodeks-rodzinny-i-opiekunczy": KRO,
  "kodeks-postepowania-administracyjnego": KPA,
};

export function zrodlaArtykulu(akt: string, numer: string): ZrodlaArtykulu | undefined {
  return ZRODLA_PRZEPISOW[akt]?.[numer];
}
