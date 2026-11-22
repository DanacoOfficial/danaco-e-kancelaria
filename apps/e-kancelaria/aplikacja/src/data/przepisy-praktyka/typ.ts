// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
export type PytanieArtykulu = {
  q: string;
  a: string;
  /** Dosłowne fragmenty brzmienia przepisu, na których opiera się odpowiedź. */
  kotwice?: string[];
};

export type PraktykaArtykulu = {
  temat: string;
  skutek: string[];
  pytania: PytanieArtykulu[];
  /** Liczby pominięte przy kontroli (odwołania do innych przepisów). */
  liczby?: string[];
};

export type PraktykaKodeksu = Record<string, PraktykaArtykulu>;

export type PraktykaAktu = {
  jakCzytac: string[];
  pytania: PytanieArtykulu[];
};
