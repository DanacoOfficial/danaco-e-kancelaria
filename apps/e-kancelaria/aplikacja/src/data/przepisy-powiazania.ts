// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Powiązania artykułów z listy jawnej z poradami i usługami (plan N-1, N-4).
// Klucz: `${slugAktu}/${numer}`, np. "kodeks-rodzinny-i-opiekunczy/56".

export type PowiazaniaArtykulu = {
  /** Ścieżki poradników, np. "/porady/rozwod-krok-po-kroku". */
  porady: string[];
  /** Ścieżki usług: hub tematu "/rozwod" albo strona miasto×temat. */
  uslugi: string[];
};

export const POWIAZANIA: Record<string, PowiazaniaArtykulu> = {};

export function powiazaniaArtykulu(akt: string, numer: string): PowiazaniaArtykulu {
  return POWIAZANIA[`${akt}/${numer}`] ?? { porady: [], uslugi: [] };
}
