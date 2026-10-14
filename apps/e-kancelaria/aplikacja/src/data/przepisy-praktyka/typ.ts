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
