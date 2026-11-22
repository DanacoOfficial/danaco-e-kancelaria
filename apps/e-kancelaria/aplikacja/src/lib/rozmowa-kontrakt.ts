// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Typy i budzety warstwy rozmowy. Jedno zrodlo prawdy:
// /srv/danaco/konsolidacja-lex/wyszukiwarka-analityczna/kontrakt.json (wersja 1.0.0).
// Ten plik jest odbiciem sekcji `budzet`, `komunikaty` i `identyfikator_trafienia`
// tamtego pliku po stronie TypeScriptu — przy rozbieznosci rozstrzyga kontrakt.json.

import type { ZakresSzukania } from "@/lib/przepisy";

/** kontrakt.json -> budzet. Nadpisanie przez DANACO_LEX_ROZMOWA_<NAZWA>. */
function liczba(nazwa: string, domyslna: number): number {
  const surowa = process.env[`DANACO_LEX_ROZMOWA_${nazwa}`];
  if (!surowa) return domyslna;
  const w = Number(surowa);
  return Number.isFinite(w) && w > 0 ? w : domyslna;
}

// Decyzja właściciela z 12.10.2026 (rejestr § 14 pkt 1): bez sztucznych budżetów
// rozmowy. Rozmowa kończy się, gdy każdy wątek ma trafienie albo dwie kolejne
// rundy nie dają nowych trafień (`brak_postepu`). Wartości poniżej to wyłącznie
// zabezpieczenia techniczne: `rundy_maks*` chroni pętlę przed nieskończonym
// biegiem, `czas_calkowity_s` odpowiada limitowi czasu engine wyszukiwarki
// (LEX_SILNIK_LIMIT_CZASU=300, `lex-analysis-client.ts`), a `limit_maks` (50 wywołań
// bazy) i `limit_domyslny` wynikają z granicy API bazy (`hi=50`).
export const BUDZET = {
  rundy_maks: liczba("RUNDY_MAKS", 30),
  rundy_maks_zlozone: liczba("RUNDY_MAKS_ZLOZONE", 30),
  czas_do_pierwszego_wyniku_s: liczba("CZAS_DO_PIERWSZEGO_WYNIKU_S", 20),
  czas_calkowity_s: liczba("CZAS_CALKOWITY_S", 360),
  brak_postepu_rund: liczba("BRAK_POSTEPU_RUND", 2),
  pytania_maks_sesja: liczba("PYTANIA_MAKS_SESJA", 2),
  pytania_maks_tura: liczba("PYTANIA_MAKS_TURA", 1),
  pytanie_ttl_s: liczba("PYTANIE_TTL_S", 120),
  prog_dopytania: liczba("PROG_DOPYTANIA", 0.5),
  limit_domyslny: liczba("LIMIT_DOMYSLNY", 12),
  limit_maks: liczba("LIMIT_MAKS", 50),
  sesja_ttl_s: liczba("SESJA_TTL_S", 900),
  bufor_ramek: liczba("BUFOR_RAMEK", 500),
  sse_retry_ms: liczba("SSE_RETRY_MS", 3000),
  sse_puls_s: liczba("SSE_PULS_S", 15),
  poprawek_walidatora_maks: liczba("POPRAWEK_WALIDATORA_MAKS", 1),
} as const;

export const REPOZYTORIA = ["przepisy", "orzecznictwo", "komentarze", "linie"] as const;
export type Repozytorium = (typeof REPOZYTORIA)[number];

export type StanSesji =
  | "utworzona"
  | "rozbior"
  | "dopytanie"
  | "odpowiedz_uzytkownika"
  | "przeszukiwanie"
  | "selekcja"
  | "odpowiedz"
  | "doprecyzowanie"
  | "zamknieta";

export type PowodZakonczenia =
  | "pokrycie"
  | "limit_rund"
  | "limit_czasu"
  | "budzet"
  | "brak_postepu";

/** kontrakt.json -> maszyna_stanow.powody_zakonczenia. Powod zawsze pokazywany. */
export function powodTekst(
  powod: PowodZakonczenia,
  rund: number,
  sekund: number,
  limitRund: number,
): string {
  switch (powod) {
    case "pokrycie":
      return "Zakończono: każdy rozpoznany wątek zapytania ma trafienie.";
    case "limit_rund":
      return `Zakończono po ${rund} rundach (limit ${limitRund}). Wyniki mogą być niepełne.`;
    case "limit_czasu":
      return `Zakończono po ${sekund} s (limit ${BUDZET.czas_calkowity_s} s). Wyniki mogą być niepełne.`;
    case "budzet":
      return "Zakończono: wyczerpany budżet sesji. Wyniki mogą być niepełne.";
    case "brak_postepu":
      return "Zakończono: dwie kolejne rundy nie przyniosły nowych trafień.";
  }
}

// ─── Identyfikator trafienia ────────────────────────────────────────────
// kontrakt.json -> identyfikator_trafienia. `numer_kanon` stoi PRZED `numer`:
// artykuly.numer niesie postac sklejona (10291), numer_kanon postac z daszkiem
// (1029^1) — bez tego art. 1029(1) myli sie z art. 10291.

export const WZORZEC_IDENTYFIKATORA = /^(przepis|orzeczenie|komentarz|linia):\S+$/;

export function idPrzepisu(aktSkrot: string, numerKanon: string | null | undefined, numer: string): string {
  const klucz = String(numerKanon || "").trim() || String(numer || "").trim();
  return `przepis:${String(aktSkrot || "").trim()}:${klucz}`;
}
export const idOrzeczenia = (id: number | string) => `orzeczenie:${id}`;
export const idKomentarza = (id: number | string) => `komentarz:${id}`;
export const idLinii = (id: number | string) => `linia:${id}`;

// ─── Komunikaty kanalu (kontrakt.json -> komunikaty.do_klienta) ─────────

export interface Wymiar {
  id: string;
  nazwa: string;
  rodzaj:
    | "instytucja"
    | "jednostka_redakcyjna"
    | "podmiot"
    | "czynnosc"
    | "termin"
    | "kwota"
    | "sad"
    | "dziedzina"
    | "okres";
  wartosc_rozpoznana: string | null;
}

export interface RamkaRozbior {
  typ: "lex.rozbior";
  id_sesji: string;
  nr: number;
  czas: string;
  wymiary: Wymiar[];
  ocena_okreslonosci: number;
  okreslonosc_slownie: "ogolne" | "czesciowo_okreslone" | "okreslone";
  zbiory_planowane: Repozytorium[];
  zlozone: boolean;
  plan_rund?: string[];
}

export interface OpcjaPytania {
  wartosc: string;
  etykieta: string;
  /** Co ta odpowiedz zrobi ze zbiorem wynikow. Liczona z trafien, nie zgadywana. */
  skutek: string;
}

export interface RamkaPytanie {
  typ: "lex.pytanie";
  id_sesji: string;
  nr: number;
  czas: string;
  id_pytania: string;
  tresc: string;
  opcje: OpcjaPytania[];
  /** Stale true — kontrakt nie dopuszcza pytania bez wyjscia. */
  czy_mozna_pominac: true;
  /** Stale true — obok opcji zawsze pole wlasne. */
  pole_wlasne: true;
  /** Stale true — pytanie, ktore nie zmienia zbioru, jest zabronione. */
  zmienia_zbior: true;
  czym_zmienia: string;
  numer_pytania: number;
}

export interface RamkaPostep {
  typ: "lex.postep_wyszukiwania";
  id_sesji: string;
  nr: number;
  czas: string;
  numer_rundy: number;
  rund_maks: number;
  zapytanie_wykonane: Record<string, unknown>;
  liczba_trafien: number;
  liczba_nowych: number;
  opis: string;
  wymiary_pokryte: string[];
  czas_od_startu_ms: number;
}

export interface RamkaTrafienia {
  typ: "lex.trafienia_czastkowe";
  id_sesji: string;
  nr: number;
  czas: string;
  repozytorium: Repozytorium;
  numer_rundy: number;
  rekordy: Array<Record<string, unknown>>;
  /** null = nieustalona. Interfejs NIE podstawia dlugosci tablicy. */
  liczba_wszystkich_w_repozytorium: number | null;
  /** okno = liczba z pobranego okna; baza = liczba z calej bazy. */
  zakres_liczby: "okno" | "baza";
  pokazano_od: number;
  przyrostowo: boolean;
}

export interface Przypis {
  nr: number;
  trafienie: string;
}

export interface SekcjaZPrzypisem {
  zdanie: string;
  przypisy: Przypis[];
  wartosci_liczbowe?: Array<{ rodzaj: "termin" | "kwota" | "data"; wartosc: string; jednostka?: string | null }>;
}

export interface SekcjaWarunkowa {
  zdanie: string;
  obecna: boolean;
  przypisy?: Przypis[];
}

export interface Analiza {
  ustalenie: SekcjaZPrzypisem;
  podstawa: SekcjaZPrzypisem;
  warunek: SekcjaZPrzypisem;
  orzecznictwo: SekcjaZPrzypisem & {
    stanowisko: "dominujace" | "rozbiezne" | "jednolite" | "brak";
    stanowiska?: Array<{ opis: string; przypisy: Przypis[] }>;
  };
  luka: SekcjaWarunkowa;
  kierunek: SekcjaWarunkowa;
}

export interface RamkaAnaliza {
  typ: "lex.analiza";
  id_sesji: string;
  nr: number;
  czas: string;
  sekcje: Analiza;
  rejestr_przypisow: Przypis[];
  kolejnosc_repozytoriow: Repozytorium[];
  wariantowe: boolean;
  budzet_niepelny: boolean;
  /** Stala tresc z kontraktu. Interfejs renderuje tym samym stopniem pisma co omowienie. */
  zastrzezenie: string;
  /**
   * Sugerowane pytania dalsze (§ 5.4 pkt 6 zlecenia: co najmniej trzy).
   * Do 07.09.2026 engine oddawal je w polu `dalej`, a interfejs brał z nich
   * wylacznie pierwsze — jako sekcje „Co zawezi wynik". Reszta ginela.
   */
  pytania_dalsze: string[];
  walidacja: { u2: "przeszla" | "nieudana"; poprawek: number; naruszenia?: string[] };
}

export interface RamkaZakonczono {
  typ: "lex.zakonczono";
  id_sesji: string;
  nr: number;
  czas: string;
  powod: PowodZakonczenia;
  powod_tekst: string;
  rund_wykonanych: number;
  czas_calkowity_ms: number;
  trafien_lacznie: number;
  zapytania_wykonane: Array<Record<string, unknown>>;
  zuzycie: { tokeny_wej: number; tokeny_wyj: number; wywolan_modelu: number; wywolan_szukaj: number };
}

export interface RamkaBlad {
  typ: "lex.blad";
  id_sesji: string;
  nr: number;
  czas: string;
  kod: "sesja_wygasla" | "luka_w_dzienniku" | "api_niedostepne" | "walidacja_nieudana" | "przeciazenie";
  komunikat: string;
  mozna_ponowic: boolean;
}

export type Ramka =
  | RamkaRozbior
  | RamkaPytanie
  | RamkaPostep
  | RamkaTrafienia
  | RamkaAnaliza
  | RamkaZakonczono
  | RamkaBlad;

export const ZASTRZEZENIE = "";

/** Zakres pobrany przez `szukajWBazie` odpowiada repozytorium jeden do jednego. */
export const ZAKRES_NA_REPOZYTORIUM: Record<ZakresSzukania, Repozytorium> = {
  przepisy: "przepisy",
  orzecznictwo: "orzecznictwo",
  komentarze: "komentarze",
  linie: "linie",
};
