// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import daty from "@/data/daty-zmian.json";
import { DATA_STANU } from "@/data/data-stanu";

// Prawdziwe daty zmian treści (scripts/daty-zmian.mjs, ostatni commit pliku z treścią).
// Wspólna stała DATA_STANU zostaje tylko jako zapas dla stron spoza spisu.

type Spis = Record<string, string | null>;

const strony = daty.strony as Spis;
const przepisy = daty.przepisy as Spis;
const miastaTematy = daty.miastaTematy as Spis;

const naIso = (d: string | null | undefined): string =>
  !d ? DATA_STANU : /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T00:00:00.000Z` : new Date(d).toISOString();

/** Najpóźniejsza z dat (ISO); puste pomija. */
export function najpozniej(...d: (string | null | undefined)[]): string {
  return d.filter((x): x is string => Boolean(x)).map(naIso).sort().pop() ?? DATA_STANU;
}

export const dataStrony = (sciezka: string): string => naIso(strony[sciezka]);
export const dataPrzepisow = (slugAktu: string): string => naIso(przepisy[slugAktu] ?? strony["/przepisy"]);
export const dataMiastaTematu = (temat: string): string => naIso(miastaTematy[temat]);
export const dataMiasta = (): string => najpozniej(strony["/miasta/[miasto]"], strony["/miasta"]);
