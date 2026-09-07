// Stan sesji rozmowy po stronie serwera.
//
// Rejestr trafien MUSI byc serwerowy — gdyby przyszedl od przegladarki, walidator U2
// sprawdzalby zmyslona sygnature wobec zbioru, ktory tez moglby byc zmyslony.
// Sesje zyja w pamieci procesu: e-kancelaria.app chodzi jako pojedyncza usluga
// (`e-kancelaria.service`, jeden proces Next w trybie standalone), tak samo jak
// licznik zapytan w `src/middleware.ts`. Przy przejsciu na wiele instancji ten
// modul trzeba przeniesc do wspolnego magazynu — i to jest jedyne miejsce do zmiany.

import { BUDZET, type PowodZakonczenia, type Ramka, type Repozytorium, type StanSesji } from "@/lib/rozmowa-kontrakt";
import type { PozycjaRejestru } from "@/lib/rozmowa-rejestr";
import type { FiltryOrzecznictwa } from "@/lib/przepisy";

export interface Pytanie {
  id_pytania: string;
  wymiar: "akt" | "sad_typ";
  wystawione_ms: number;
  numer: number;
}

export interface Sesja {
  id: string;
  fraza: string;
  stan: StanSesji;
  utworzona_ms: number;
  dotknieta_ms: number;
  nr: number;
  /** Bufor ramek do wznowienia po Last-Event-ID. */
  bufor: Array<{ nr: number; ramka: Ramka }>;
  rejestr: Map<string, PozycjaRejestru>;
  /** Identyfikatory widziane w poprzednich rundach — do liczenia `liczba_nowych`. */
  widziane: Set<string>;
  rund: number;
  rund_maks: number;
  pytan_zadanych: number;
  pytanie_otwarte: Pytanie | null;
  filtry: FiltryOrzecznictwa;
  zbiory: Repozytorium[];
  /** Wyszukiwanie wariantowe — gdy uzytkownik pominal pytanie. */
  wariantowe: boolean;
  zapytania_wykonane: Array<Record<string, unknown>>;
  wywolan_szukaj: number;
  wywolan_modelu: number;
  powod: PowodZakonczenia | null;
  /** Ostatnia znana liczba trafien na repozytorium (do licznika i pustych repozytoriow). */
  liczby: Record<Repozytorium, number>;
}

const SESJE = new Map<string, Sesja>();

function sprzatnij() {
  const teraz = Date.now();
  for (const [id, s] of SESJE) {
    if (teraz - s.dotknieta_ms > BUDZET.sesja_ttl_s * 1000) SESJE.delete(id);
  }
}

export function utworzSesje(fraza: string, zlozone: boolean): Sesja {
  sprzatnij();
  const s: Sesja = {
    id: crypto.randomUUID(),
    fraza,
    stan: "utworzona",
    utworzona_ms: Date.now(),
    dotknieta_ms: Date.now(),
    nr: 0,
    bufor: [],
    rejestr: new Map(),
    widziane: new Set(),
    rund: 0,
    rund_maks: zlozone ? BUDZET.rundy_maks_zlozone : BUDZET.rundy_maks,
    pytan_zadanych: 0,
    pytanie_otwarte: null,
    filtry: {},
    zbiory: ["przepisy", "orzecznictwo", "komentarze", "linie"],
    wariantowe: false,
    zapytania_wykonane: [],
    wywolan_szukaj: 0,
    wywolan_modelu: 0,
    powod: null,
    liczby: { przepisy: 0, orzecznictwo: 0, komentarze: 0, linie: 0 },
  };
  SESJE.set(s.id, s);
  return s;
}

export function pobierzSesje(id: string): Sesja | null {
  sprzatnij();
  const s = SESJE.get(id);
  if (!s) return null;
  s.dotknieta_ms = Date.now();
  return s;
}

export function zapiszRamke(s: Sesja, ramka: Ramka): number {
  s.nr += 1;
  s.dotknieta_ms = Date.now();
  s.bufor.push({ nr: s.nr, ramka });
  if (s.bufor.length > BUDZET.bufor_ramek) s.bufor.shift();
  return s.nr;
}

export function liczbaSesji(): number {
  sprzatnij();
  return SESJE.size;
}
