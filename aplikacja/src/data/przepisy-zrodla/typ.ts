// Kontrakt danych źródłowych strefy przepisów (plan N-1, zasada budowy treści prawnych).
// Treść merytoryczna to dosłowne fragmenty źródeł; każdy fragment niesie pełny podpis.

export type RodzajZrodla =
  | "uchwała"
  | "wyrok"
  | "postanowienie"
  | "zasada prawna"
  | "uzasadnienie projektu"
  | "druk sejmowy"
  | "opinia"
  | "inny dokument urzędowy";

export type Cytat = {
  /** Dosłowny fragment źródła, bez parafrazy. */
  tekst: string;
  zrodlo: {
    organ: string;
    rodzaj: RodzajZrodla;
    sygnatura?: string;
    tytul?: string;
    /** RRRR-MM-DD */
    data: string;
    url: string;
    /** Identyfikator orzeczenia w bazie Danaco LEX, jeśli dotyczy. */
    idLex?: string;
  };
};

export type ZmianaPrzepisu = {
  /** RRRR-MM-DD */
  data: string;
  opis: string;
  publikator: string;
  url?: string;
};

export type ZrodlaArtykulu = {
  orzecznictwo: Cytat[];
  prawodawca: Cytat[];
  historiaZmian: ZmianaPrzepisu[];
  /** Tylko dla przepisów uchylonych, wyłącznie gdy wynika z ustawy uchylającej. */
  nastepca?: { akt: string; artykul: string; zrodlo: string; url: string };
};

/** Klucz: numer artykułu w postaci z listy jawnej (np. "118", "183a"). */
export type ZrodlaKodeksu = Record<string, ZrodlaArtykulu>;
