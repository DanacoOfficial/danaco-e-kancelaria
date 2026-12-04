// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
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

/** Komentarz z bazy Danaco LEX — wyłącznie dane bibliograficzne, bez treści komentarza. */
export type KomentarzBazy = {
  autor: string;
  publikacja: string;
  wydawnictwo: string;
  rok: string;
  stanPrawny: string;
};

/** Orzeczenie wybrane do strony artykułu; `tekst` to dosłowny początek tezy z bazy (jedno–dwa zdania). */
export type OrzeczenieArtykulu = Cytat & {
  /** SN, SA, NSA albo WSA. */
  sadTyp: string;
  /** Teza redakcyjna albo wyprowadzona z uzasadnienia (oznaczana na stronie osobno). */
  tezaRodzaj: "redakcyjna" | "wyprowadzona";
  /** Czy pełną datę potwierdza baza (data pewna) albo nagłówek orzeczenia; inaczej pokazujemy sam rok. */
  dataPotwierdzona: boolean;
  /** Zdanie wyjaśniające, gdy orzeczenie dotyczy przepisu powiązanego (np. art. 385¹ przy art. 385). */
  uwaga?: string;
  /** Orzeczenie wiodące linii orzeczniczej przy tym przepisie. */
  wiodace?: { orzeczenWLinii: number | null; ugruntowana: boolean };
  /** W ilu orzeczeniach bazy to orzeczenie jest powołane. */
  powolan?: number;
  /** `WIERNY` — lex_wiernosc_cytatu potwierdził cytat po sygnaturze; `WIERNY_PO_ID` — cytat zgodny z tezą rekordu o tym identyfikatorze (sygnatura zdublowana w bazie). */
  sprawdzono: { dnia: string; wiernosc: "WIERNY" | "WIERNY_PO_ID"; sygnaturaWTekscie: boolean };
};

/** Dane artykułu pobrane z bazy (scripts/odswiez-przepisy-lex.mjs). */
export type BazaArtykulu = {
  /** RRRR-MM-DD — dzień pobrania z bazy. */
  pobrano: string;
  idDanacoLex: string;
  /** Brzmienie przepisu z dnia pobrania; zapas na wypadek niedostępności bazy. */
  tekst: string;
  obowiazujeOd: string | null;
  publikator: string | null;
  brzmienHistorycznych: number | null;
  liczbaOrzeczen: number;
  liczbaLinii: number;
  komentarze: KomentarzBazy[];
  linie: { tytul: string; orzeczen: number; ugruntowana: boolean }[];
};

export type ZrodlaArtykulu = {
  orzecznictwo: OrzeczenieArtykulu[];
  prawodawca: Cytat[];
  historiaZmian: ZmianaPrzepisu[];
  /** Tylko dla przepisów uchylonych, wyłącznie gdy wynika z ustawy uchylającej. */
  nastepca?: { akt: string; artykul: string; zrodlo: string; url: string };
  baza?: BazaArtykulu;
};

/** Klucz: numer artykułu w postaci z listy jawnej (np. "118", "183a"). */
export type ZrodlaKodeksu = Record<string, ZrodlaArtykulu>;
