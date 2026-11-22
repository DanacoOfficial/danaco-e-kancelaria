// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Klient usługi repozytorium prawa (danaco-data:8015) — wyłącznie po stronie
// serwera. Osobny od `lib/przepisy.ts` (proxy 3200 → API 8761): tamten obsługuje
// wyszukiwanie i kartę wyniku, ta usługa oddaje gotowe drzewa, wykazy
// komentarzy, linii orzeczniczych i klauzul oraz karty pojedynczych pozycji.

const ADRES = process.env.LEX_REPO_URL || "http://10.66.0.2:8015";
const SEKRET = process.env.LEX_REPO_SEKRET || "";

type Zapytanie = Record<string, string | number | undefined | null>;

/**
 * Odczyt z usługi repozytorium. Zwraca `null` przy każdej odmowie — strona
 * pokazuje wtedy komunikat, nigdy treści niepełnej. Brak sekretu też daje
 * `null`, żeby błąd konfiguracji nie kończył się wyjątkiem na ekranie.
 */
export async function odczyt<T>(
  sciezka: string,
  zapytanie: Zapytanie = {},
  limitMs = 15000,
  rewalidacja = 600,
): Promise<T | null> {
  if (!SEKRET) return null;
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(zapytanie)) {
    if (v !== undefined && v !== null && String(v).length > 0) p.set(k, String(v));
  }
  const pytajnik = p.toString() ? `?${p}` : "";
  try {
    const res = await fetch(`${ADRES}${sciezka}${pytajnik}`, {
      headers: { "X-Lex-Sekret": SEKRET },
      signal: AbortSignal.timeout(limitMs),
      next: { revalidate: rewalidacja },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

// ── Kształty odpowiedzi ─────────────────────────────────────────────────────

export interface Galaz {
  nazwa: string;
  aktow?: number;
  orzeczen?: number;
}

export interface PoziomDrzewa {
  poziom: "publikator" | "rocznik" | "akt";
  publikator?: string;
  rocznik?: string;
  galezie?: Galaz[];
  aktow_lacznie?: number;
  akty?: AktWDrzewie[];
  razem?: number;
  strona?: number;
  na_strone?: number;
}

export interface AktWDrzewie {
  skrot: string;
  nazwa: string;
  status: string | null;
  status_grupa: string;
  publikator: string | null;
  wejscie_w_zycie: string | null;
  jednostek: number;
}

export interface PoziomOrzecznictwa {
  poziom: "dziedzina" | "rodzaj_sadu" | "sad";
  dziedzina?: string;
  sad_typ?: string;
  galezie: Galaz[];
  orzeczen_lacznie?: number;
}

export interface WpisKomentarza {
  id: number;
  kodeks: string;
  numer_artykulu: string | null;
  tytul_artykulu: string | null;
  autor: string | null;
  publikacja: string | null;
  rok_wydania: string | null;
  wydawnictwo: string | null;
  liczba_znakow: number | null;
}

export interface WykazKomentarzy {
  razem: number;
  strona: number;
  na_strone: number;
  komentarze: WpisKomentarza[];
  kodeksy?: Array<{ kodeks: string; n: number }>;
}

export interface KartaKomentarza {
  komentarz: WpisKomentarza & {
    stan_prawny: string | null;
    kompletnosc: string | null;
    tresc: string | null;
  };
}

export interface WpisLinii {
  id: number;
  tytul: string;
  autor: string | null;
  publikator: string | null;
  rok: string | null;
  dziedzina: string | null;
  zagadnienie: string | null;
  liczba_pogladow: number | null;
  liczba_cytowanych: number | null;
}

export interface WykazLinii {
  razem: number;
  strona: number;
  na_strone: number;
  linie: WpisLinii[];
  dziedziny?: Array<{ dziedzina: string | null; n: number }>;
}

export interface KartaLinii {
  linia: WpisLinii & { status: string | null; tresc: string | null };
  orzeczenia: Array<{
    id: number | null;
    sygnatura: string;
    sad_typ: string | null;
    data_wyroku: string | null;
    teza: string | null;
  }>;
}

export interface WpisKlauzuli {
  id: number;
  numer: string | null;
  tresc: string;
  data_wpisu: string | null;
  sygn_sokik: string | null;
  data_wyroku: string | null;
  branza: string | null;
  status_rejestr: string | null;
}

export interface WykazKlauzul {
  razem: number;
  strona: number;
  na_strone: number;
  klauzule: WpisKlauzuli[];
  branze?: Array<{ branza: string | null; n: number }>;
}

export interface KartaKlauzuli {
  klauzula: WpisKlauzuli & { sad: string | null; zrodlo: string | null };
  orzeczenia: Array<{ id: number; sygnatura: string; sad_typ: string | null; data_wyroku: string | null }>;
}

export interface Slowniki {
  sady: Array<{ kod: string; nazwa: string; n: number }>;
  statusy_aktow: Array<{ kod: string; nazwa: string }>;
  branze_klauzul: Array<{ branza: string | null; n: number }>;
  dziedziny_linii: Array<{ dziedzina: string | null; n: number }>;
  kodeksy_komentarzy: Array<{ kodeks: string | null; n: number }>;
}

export interface WpisOrzeczenia {
  id: number;
  danaco_id: number | null;
  danaco_sygnatura: string | null;
  sygnatura: string;
  sad: string | null;
  sad_typ: string | null;
  rodzaj: string | null;
  data_wyroku: string | null;
  teza: string | null;
  teza_pochodna: string | null;
  tekst_znakow: number | null;
}

export interface WykazOrzeczen {
  razem: number;
  strona: number;
  na_strone: number;
  przyblizone?: boolean;
  tryb: string;
  orzeczenia: WpisOrzeczenia[];
}

export interface KartaOrzeczenia {
  orzeczenie: WpisOrzeczenia & {
    sad_pelny: string | null;
    dziedzina: string | null;
    lex_nr: string | null;
    tytul: string | null;
    zrodlo: string | null;
  };
  tekst: string | null;
  autotezy: Array<{ pozycja: number; norma: string | null; teza: string; zrodlo: string | null }>;
  przepisy: Array<{
    akt_skrot: string;
    numer: string;
    paragraf: string | null;
    surowy: string | null;
    oznaczenie: string | null;
    tytul: string | null;
  }>;
  cytuje: Array<{ cel_id: number | null; sygnatura_cel: string; wystapien: number }>;
  cytowane_przez: { razem: number; lista: Array<{ zrodlo_id: number; sygnatura: string; data_wyroku: string | null }> };
  ranking: number;
  klauzule: Array<{ id: number; numer: string | null; tresc: string; branza: string | null }>;
  linie: Array<{ id: number; tytul: string; dziedzina: string | null }>;
}

// ── Odczyty ─────────────────────────────────────────────────────────────────

export const drzewoAktow = (publikator?: string, rocznik?: string, strona?: number) =>
  odczyt<PoziomDrzewa>("/drzewo", { publikator, rocznik, strona }, 20000, 3600);

export const drzewoOrzecznictwa = (dziedzina?: string, sad_typ?: string) =>
  odczyt<PoziomOrzecznictwa>("/drzewo-orzecznictwa", { dziedzina, sad_typ }, 30000, 3600);

export const wykazKomentarzy = (p: { q?: string; kodeks?: string; numer?: string; strona?: number }) =>
  odczyt<WykazKomentarzy>("/komentarze", p, 20000, 600);

export const kartaKomentarza = (id: number) =>
  odczyt<KartaKomentarza>(`/komentarze/${id}`, {}, 20000, 3600);

export const wykazLinii = (p: { q?: string; dziedzina?: string; strona?: number }) =>
  odczyt<WykazLinii>("/linie", p, 20000, 600);

export const kartaLinii = (id: number) => odczyt<KartaLinii>(`/linie/${id}`, {}, 20000, 3600);

export const wykazKlauzul = (p: { q?: string; branza?: string; strona?: number }) =>
  odczyt<WykazKlauzul>("/klauzule", p, 20000, 600);

export const kartaKlauzuli = (id: number) => odczyt<KartaKlauzuli>(`/klauzule/${id}`, {}, 20000, 3600);

export const slowniki = () => odczyt<Slowniki>("/slowniki", {}, 20000, 3600);

// Limit 100 s, nie 30: wykaz wojewódzkich sądów administracyjnych (1,8 mln
// pozycji) liczy się w usłudze 84–92 s — przy 30 s odczyt kończył się niczym,
// a bufor usługi nigdy nie zdążył się zapełnić. Wykaz wchodzi na jawne żądanie.
export const wykazOrzeczen = (p: { q?: string; sad?: string; od?: string; do?: string; sygnatura?: string; strona?: number }) =>
  odczyt<WykazOrzeczen>("/orzeczenia", p, 100000, 300);

export const kartaOrzeczenia = (id: number) =>
  odczyt<KartaOrzeczenia>(`/orzeczenia/${id}`, {}, 30000, 3600);

/**
 * Pełne nazwy aktów dla podanych skrótów. § 7 zakazuje skrótów aktów
 * w wykazach i nagłówkach, a wykazy komentarzy niosą sam skrót („KC",
 * „DU/1999/931"). Odczyt idzie partiami po sześć i jest buforowany na dobę.
 */
export async function nazwyAktow(skroty: string[]): Promise<Map<string, string>> {
  const mapa = new Map<string, string>();
  const unikalne = [...new Set(skroty.filter(Boolean))];
  for (let i = 0; i < unikalne.length; i += 6) {
    const partia = unikalne.slice(i, i + 6);
    const wyniki = await Promise.all(
      partia.map((s) =>
        odczyt<{ akt?: { nazwa?: string } }>(`/akty/${encodeURIComponent(s)}`, {}, 8000, 86400),
      ),
    );
    partia.forEach((s, j) => {
      const nazwa = wyniki[j]?.akt?.nazwa;
      if (nazwa) mapa.set(s, nazwa);
    });
  }
  return mapa;
}

/**
 * Numer jednostki z indeksem górnym w postaci znakowej: `44^1` → `44¹`.
 * § 7 wymaga poprawnego indeksu, a nie zapisu „441" ani „44(1)".
 */
const CYFRY_GORNE = "⁰¹²³⁴⁵⁶⁷⁸⁹";

export function numerZIndeksem(numer: string, numerKanon?: string | null): string {
  const zrodlo = numerKanon && numerKanon.includes("^") ? numerKanon : numer;
  return String(zrodlo).replace(/\^(\d+)/g, (_, cyfry: string) =>
    [...cyfry].map((c) => CYFRY_GORNE[Number(c)] ?? c).join(""),
  );
}
