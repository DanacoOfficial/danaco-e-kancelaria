// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Klient repozytorium instytucji — wołany wyłącznie po stronie serwera (SSR).
// Nigdy nie sięga bazy wprost: idzie przez proxy na 127.0.0.1:3400
// (instytucje_proxy.py), który realizuje białą listę czynności, limity czasu
// i limit współbieżności, a dalej przez sieć prywatną do API na danaco-data.
// Wzorzec: src/lib/przepisy.ts (strefa przepisów).

const PROXY = process.env.INSTYTUCJE_PROXY_URL || "http://127.0.0.1:3400";

type Koperta<T> = { ok: boolean; dane?: T; kod?: string; przyczyna?: string };

export type WynikProxy<T> = { dane: T | null; blad: string | null };

// Proxy czeka do 5 s na wolne miejsce w kolejce i do PROXY_LIMIT_S (8 s) na API; klient czeka dłużej o sekundę na sieć,
// żeby poprawna, choć wolniejsza odpowiedź proxy nie była pokazywana jako awaria.
const W = Number(process.env.INSTYTUCJE_LIMIT_MS);
export const LIMIT_INSTYTUCJI_MS = Number.isFinite(W) && W > 0 ? W : 14_000;

// API repozytorium ma sufit 32 równoczesnych żądań (503 „Usługa przeciążona”); w czasie budowy witryny (23 procesy
// generujące strony miast i mapę jednostek) sufit bywa przekroczony, więc 503 i błąd sieci są ponawiane z odstępem.
export const PROBY_INSTYTUCJI = 3;
const ODSTEP_PONOWIENIA_MS = 250;
const odczekaj = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function wolaj<T>(czynnosc: string, parametry: Record<string, string | number | undefined>, limitMs = LIMIT_INSTYTUCJI_MS): Promise<WynikProxy<T>> {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(parametry)) if (v !== undefined && v !== "") q.set(k, String(v));
  for (let proba = 1; ; proba++) {
    try {
      const res = await fetch(`${PROXY}/${czynnosc}?${q.toString()}`, {
        method: "GET",
        signal: AbortSignal.timeout(limitMs),
        next: { revalidate: 3600 },
      });
      if (res.status === 503 && proba < PROBY_INSTYTUCJI) {
        await odczekaj(ODSTEP_PONOWIENIA_MS * proba);
        continue;
      }
      const koperta = (await res.json()) as Koperta<T>;
      if (!res.ok || !koperta.ok) {
        if (res.status === 404) return { dane: null, blad: "nie_znaleziono" };
        return { dane: null, blad: koperta.przyczyna || koperta.kod || `kod ${res.status}` };
      }
      return { dane: koperta.dane ?? null, blad: null };
    } catch {
      if (proba < PROBY_INSTYTUCJI) {
        await odczekaj(ODSTEP_PONOWIENIA_MS * proba);
        continue;
      }
      return { dane: null, blad: "Repozytorium instytucji nie odpowiada. Spróbuj za chwilę." };
    }
  }
}

export interface JednostkaSkrot {
  id: number;
  rodzaj: "sad" | "prokuratura" | "kancelaria_komornicza";
  szczebel: string | null;
  nazwa: string;
  etykieta: string;
  adres: string | null;
  ulica: string | null;
  nr_domu: string | null;
  kod_pocztowy: string | null;
  miejscowosc: string | null;
  wojewodztwo: string | null;
  telefon: string | null;
  email: string | null;
  www: string | null;
  jednostka_nadrzedna_id: number | null;
}

export interface Wydzial {
  id: number;
  numer: string | null;
  nazwa: string;
  rodzaj_spraw: string | null;
  rodzaj_spraw_nazwa: string | null;
  telefon: string | null;
  email: string | null;
  ulica: string | null;
  nr_domu: string | null;
  kod_pocztowy: string | null;
  miejscowosc: string | null;
  przewodniczacy: string | null;
}

export interface Osoba {
  funkcja: string;
  imie: string | null;
  nazwisko: string | null;
  zrodlo_url: string | null;
}

export interface Obszar { rodzaj_obszaru: string; nazwa_obszaru: string }

export interface Kancelaria {
  jednostka_id: number;
  imie_nazwisko: string | null;
  nazwa_kancelarii: string;
  numer_kancelarii: string | null;
  czy_zastepca: number | null;
  status_kancelarii: string | null;
  ulica: string | null;
  nr_domu: string | null;
  kod_pocztowy: string | null;
  miejscowosc: string | null;
  telefon: string | null;
  email: string | null;
  sad_rejonowy: string | null;
}

export interface Jednostka extends JednostkaSkrot {
  faks: string | null;
  epuap: string | null;
  nip: string | null;
  regon: string | null;
  zrodlo_url: string | null;
  pobrano: string | null;
  jednostka_nadrzedna: JednostkaSkrot | null;
  lancuch_nadrzednych: JednostkaSkrot[];
  podlegle: JednostkaSkrot[];
  wydzialy: Wydzial[];
  osoby_funkcyjne: Osoba[];
  zakres_spraw: { zakres_spraw: string | null; rodzaje_spraw: string[] | null } | null;
  wlasciwosc_miejscowa: { liczba: number; obszary: Obszar[]; ucieto: boolean };
  komornicy?: { liczba: number; kancelarie: Kancelaria[]; ucieto: boolean };
  komornik?: Record<string, string | number | null> | null;
  sad_rejonowy?: JednostkaSkrot | null;
  rewir?: { liczba: number; obszary: Obszar[]; ucieto: boolean };
}

export interface KartaWlasciwosci extends JednostkaSkrot {
  epuap: string | null;
  dopasowane_obszary: Obszar[];
  dzielnice?: string[];
  zakres_spraw: { zakres_spraw: string | null } | null;
  wydzialy_wg_rodzaju_spraw: Record<string, Wydzial[]>;
  liczba_wydzialow: number;
  osoby_funkcyjne: Osoba[];
  komornicy?: { liczba: number; kancelarie: Kancelaria[]; ucieto: boolean };
}

export interface Wlasciwosc {
  miejsce: string;
  znaleziono: boolean;
  uwaga?: string;
  propozycje?: Obszar[];
  sady: Record<string, KartaWlasciwosci[]>;
  prokuratury: Record<string, KartaWlasciwosci[]>;
  uwagi: string[];
  zrodla: string[];
}

export interface Stan {
  pokrycie_procent: Record<string, { jednostki: number }>;
  wydzialy: number;
  obszary_wlasciwosci: number;
  ostatnia_udana_aktualizacja: string | null;
}

export function szukajJednostek(q: string, rodzaj?: string, limit = 60) {
  return wolaj<{ wyniki: JednostkaSkrot[]; wiecej: boolean; liczba: number }>("szukaj", { q, rodzaj, limit });
}

export interface StronaPrzegladania {
  razem: number; offset: number; limit: number; pokazano: number; wyniki: JednostkaSkrot[];
}

export interface SlownikiRepozytorium {
  rodzaje: { rodzaj: string; liczba: number }[];
  szczeble: { rodzaj: string; szczebel: string; liczba: number }[];
  wojewodztwa: { wojewodztwo: string; liczba: number }[];
  wydzialy: { nazwa: string; liczba: number }[];
}

/** Przeglądanie repozytorium: bez frazy zwraca pierwszą stronę całości. */
export function przegladajJednostki(p: {
  q?: string; rodzaj?: string; szczebel?: string; wojewodztwo?: string;
  wydzial?: string; limit?: number; offset?: number;
}) {
  return wolaj<StronaPrzegladania>("przegladaj", { ...p });
}

export function slownikiRepozytorium() {
  return wolaj<SlownikiRepozytorium>("slowniki", {});
}

export interface KomornicySadu { liczba: number; kancelarie: Kancelaria[]; ucieto: boolean }

/** Kancelarie komornicze w rewirze sądu rejonowego (art. 8 ust. 2 u.k.s.); do 200 wpisów. */
export function komornicySadu(sadId: number, limit = 200) {
  return wolaj<KomornicySadu>("komornicy", { sad_id: sadId, limit });
}

export function pobierzJednostke(id: number) {
  return wolaj<Jednostka>("jednostka", { id });
}

export function sprawdzWlasciwosc(miejsce: string) {
  return wolaj<Wlasciwosc>("wlasciwosc", { miejsce });
}

export function stanRepozytorium() {
  return wolaj<Stan>("stan", {});
}

/** Zakres spraw z rozporządzenia zaczyna się od „oraz do rozpoznawania…” — pokazujemy od czasownika. */
export function czytelnyZakres(z: string | null | undefined): string | null {
  if (!z) return null;
  return z.replace(/^\s*oraz\s+/u, "").trim();
}

export function czytelnaFunkcja(f: string): string {
  return f.replace(/_/g, " ");
}
