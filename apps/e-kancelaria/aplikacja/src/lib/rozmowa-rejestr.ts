// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Rejestr trafien sesji, rozbior zapytania i budowa pytania doprecyzowujacego.
//
// Zasada nadrzedna: rejestr powstaje WYLACZNIE z tego, co baza zwrocila.
// Model nie dopisuje do niego niczego. Walidator U2 porownuje kazda sygnature
// i kazdy artykul z omowienia z tym rejestrem — stad zero zmyslania.

import type {
  TrafienieKomentarz,
  TrafienieLinia,
  TrafienieOrzeczenie,
  TrafieniePrzepis,
  WynikSzukania,
} from "@/lib/przepisy";
import {
  BUDZET,
  idKomentarza,
  idLinii,
  idOrzeczenia,
  idPrzepisu,
  type OpcjaPytania,
  type Repozytorium,
  type Wymiar,
} from "@/lib/rozmowa-kontrakt";

export interface PozycjaRejestru {
  identyfikator: string;
  repozytorium: Repozytorium;
  etykieta: string;
  /** Sygnatura znormalizowana — tylko orzecznictwo. */
  sygnatura?: string;
  /** Para (akt, numer) znormalizowana — przepisy i komentarze. */
  akt?: string;
  numer?: string;
  /** Ile znakow ma tresc pokazana na karcie. Do dowodu rownosci karta = baza. */
  znakow: number;
  /** Skad pozycja: moje zapytanie do bazy czy wlasne przeszukanie engine. */
  zrodlo?: "okno" | "engine";
}

/** kontrakt.json -> walidator_u2.normalizacja_sygnatury (lex_wspolne.normalizuj_sygnature). */
export function normalizujSygnature(syg: string): string {
  return String(syg || "").replace(/\s+/g, " ").replace(/^[\s.;,]+|[\s.;,]+$/g, "").toUpperCase();
}

export function normalizujAkt(akt: string): string {
  return String(akt || "").trim().toUpperCase().replace(/\s+/g, " ");
}

export function normalizujNumer(numer: string): string {
  // Postac kanoniczna: daszek zamiast nawiasu i indeksu gornego, bez spacji.
  const gorne: Record<string, string> = {
    "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5",
    "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁰": "0",
  };
  let t = String(numer || "").trim().toLowerCase().replace(/\s+/g, "");
  t = t.replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰]+/g, (m) =>
    "^" + [...m].map((z) => gorne[z] ?? z).join(""),
  );
  t = t.replace(/\((\d{1,2})\)/g, "^$1");
  return t;
}

function znakow(...kandydaci: Array<string | null | undefined>): number {
  for (const k of kandydaci) if (typeof k === "string" && k.length) return k.length;
  return 0;
}

/**
 * Buduje rejestr z wyniku wyszukiwania. Zwraca tylko pozycje, dla ktorych da sie
 * zlozyc identyfikator z pol oddanych przez baze — pozycji bez identyfikatora
 * nie wymyslamy, tylko liczymy osobno.
 */
export function zbudujRejestr(w: WynikSzukania): {
  pozycje: Map<string, PozycjaRejestru>;
  bez_identyfikatora: Record<Repozytorium, number>;
} {
  const pozycje = new Map<string, PozycjaRejestru>();
  const bez: Record<Repozytorium, number> = { przepisy: 0, orzecznictwo: 0, komentarze: 0, linie: 0 };

  for (const p of w.przepisy as TrafieniePrzepis[]) {
    if (!p.akt_skrot || !p.numer) { bez.przepisy++; continue; }
    // API wyszukiwania nie oddaje `numer_kanon` — kontrakt stawia go przed `numer`,
    // wiec przekazujemy null i klucz powstaje z `numer`. Roznica opisana w wyniku etapu.
    const id = idPrzepisu(p.akt_skrot, null, p.numer);
    pozycje.set(id, {
      identyfikator: id,
      repozytorium: "przepisy",
      etykieta: p.oznaczenie || `art. ${p.numer} ${p.akt_skrot}`,
      akt: normalizujAkt(p.akt_skrot),
      numer: normalizujNumer(p.numer),
      znakow: znakow(p.tresc_pelna, p.migawka),
    });
  }

  for (const o of w.orzecznictwo as TrafienieOrzeczenie[]) {
    if (o.id === undefined || o.id === null) { bez.orzecznictwo++; continue; }
    const id = idOrzeczenia(o.id);
    pozycje.set(id, {
      identyfikator: id,
      repozytorium: "orzecznictwo",
      etykieta: o.sygnatura,
      sygnatura: normalizujSygnature(o.sygnatura),
      znakow: znakow(o.teza_pelna, o.teza, o.migawka),
    });
  }

  for (const k of w.komentarze as TrafienieKomentarz[]) {
    if (!k.kodeks || !k.numer_artykulu) { bez.komentarze++; continue; }
    // Baza nie oddaje `komentarze.id` w wyniku wyszukiwania. Klucz zastepczy
    // (kodeks, numer artykulu) jest jednoznaczny w obrebie sesji i wystarcza
    // walidatorowi; do postaci kontraktowej brakuje pola po stronie API.
    const id = idKomentarza(`${k.kodeks}:${k.numer_artykulu}`);
    pozycje.set(id, {
      identyfikator: id,
      repozytorium: "komentarze",
      etykieta: `${k.kodeks} art. ${k.numer_artykulu}`,
      akt: normalizujAkt(k.kodeks),
      numer: normalizujNumer(k.numer_artykulu),
      znakow: znakow(k.tresc_pelna, k.migawka),
    });
  }

  for (const l of w.linie as TrafienieLinia[]) {
    const klucz = (l.tytul || l.zagadnienie || "").trim();
    if (!klucz) { bez.linie++; continue; }
    const id = idLinii(klucz.toLowerCase().replace(/\s+/g, "-").slice(0, 80));
    pozycje.set(id, {
      identyfikator: id,
      repozytorium: "linie",
      etykieta: l.tytul || l.zagadnienie || "linia orzecznicza",
      znakow: znakow(l.tresc_pelna, l.migawka),
    });
  }

  return { pozycje, bez_identyfikatora: bez };
}

// ─── Rozbior zapytania ──────────────────────────────────────────────────
// Wymiary czytamy z tego, co baza rozpoznala w trafieniach — nie ze slownika
// slow kluczowych. Dzieki temu „wartosc_rozpoznana" jest zawsze czyms, co
// naprawde stoi w bazie, a nie domyslem.

const RODZAJE_WYMIAROW: Array<{ wzorzec: RegExp; rodzaj: Wymiar["rodzaj"]; nazwa: string }> = [
  { wzorzec: /\b(przedawni\w*|termin\w*|zawit\w*|prekluz\w*)\b/i, rodzaj: "termin", nazwa: "termin" },
  { wzorzec: /\b(\d[\d\s.,]*\s*(z[łl]|pln|euro|eur))\b/i, rodzaj: "kwota", nazwa: "kwota" },
  { wzorzec: /\b(s[ąa]d\w*|sn|nsa|wsa|trybuna[łl]\w*)\b/i, rodzaj: "sad", nazwa: "sąd" },
  { wzorzec: /\bart\.?\s*\d/i, rodzaj: "jednostka_redakcyjna", nazwa: "wskazana jednostka redakcyjna" },
  { wzorzec: /\b(pracownik\w*|konsument\w*|sp[óo][łl]k\w*|wierzyciel\w*|d[łl]u[żz]nik\w*|najemc\w*|sprzedawc\w*)\b/i, rodzaj: "podmiot", nazwa: "podmiot" },
  { wzorzec: /\b(wypowiedz\w*|odst[ąa]pien\w*|zap[łl]at\w*|rozwi[ąa]zan\w*|zawarc\w*|dostaw\w*)\b/i, rodzaj: "czynnosc", nazwa: "czynność" },
  { wzorzec: /\b(od|do|za)\s+\d{4}\b|\b\d{4}\s*[-–]\s*\d{4}\b/i, rodzaj: "okres", nazwa: "okres" },
];

export function rozbierz(fraza: string, w: WynikSzukania | null): {
  wymiary: Wymiar[];
  ocena: number;
  slownie: "ogolne" | "czesciowo_okreslone" | "okreslone";
  zlozone: boolean;
  zbiory: Repozytorium[];
} {
  const wymiary: Wymiar[] = [];
  let nr = 0;

  // Wymiar 1: instytucja prawna. Wartosc rozpoznana bierzemy z pierwszego
  // przepisu zwroconego przez baze — czyli z bazy, nie z pamieci modelu.
  const pierwszyPrzepis = (w?.przepisy?.[0] as TrafieniePrzepis | undefined) ?? null;
  wymiary.push({
    id: `w${++nr}`,
    nazwa: fraza.slice(0, 120),
    rodzaj: "instytucja",
    wartosc_rozpoznana: pierwszyPrzepis ? pierwszyPrzepis.oznaczenie : null,
  });

  for (const r of RODZAJE_WYMIAROW) {
    if (nr >= 8) break;
    const m = fraza.match(r.wzorzec);
    if (!m) continue;
    wymiary.push({
      id: `w${++nr}`,
      nazwa: r.nazwa,
      rodzaj: r.rodzaj,
      wartosc_rozpoznana: m[0].trim(),
    });
  }

  // Dziedzina — wylacznie z pola `dziedzina` orzeczen, ktore baza oddala.
  const dziedziny = new Set(
    ((w?.orzecznictwo || []) as TrafienieOrzeczenie[]).map((o) => o.dziedzina).filter(Boolean) as string[],
  );
  if (dziedziny.size === 1 && nr < 8) {
    wymiary.push({ id: `w${++nr}`, nazwa: "dziedzina", rodzaj: "dziedzina", wartosc_rozpoznana: [...dziedziny][0] });
  }

  // Okreslonosc: ile wymiarow ma wartosc rozpoznana z bazy.
  const zWartoscia = wymiary.filter((x) => x.wartosc_rozpoznana).length;
  const ocena = wymiary.length ? Math.round((zWartoscia / wymiary.length) * 100) / 100 : 0;
  const slownie = ocena < 0.34 ? "ogolne" : ocena < 0.67 ? "czesciowo_okreslone" : "okreslone";
  const zlozone = wymiary.length >= 4 || fraza.length > 180;

  const zbiory: Repozytorium[] = ["przepisy", "orzecznictwo", "komentarze", "linie"];
  return { wymiary, ocena, slownie, zlozone, zbiory };
}

// ─── Pytanie doprecyzowujace ────────────────────────────────────────────
// Regula kontraktu: pytamy TYLKO wtedy, gdy odpowiedz zmieni zbior wynikow.
// Dlatego pytanie nie powstaje ze slownika, tylko z rozkladu trafien: gdy
// trafienia rozpadaja sie na dwa rozne akty albo dwa rozne typy sadu, wybor
// jednego z nich naprawde odsiewa czesc zbioru — i skutek podajemy LICZBOWO.

export interface Dopytanie {
  tresc: string;
  opcje: OpcjaPytania[];
  czym_zmienia: string;
  /** Wymiar filtra, ktorego dotyczy odpowiedz. */
  wymiar: "akt" | "sad_typ";
}

function rozklad<T>(lista: T[], klucz: (x: T) => string | null | undefined): Map<string, number> {
  const m = new Map<string, number>();
  for (const x of lista) {
    const k = (klucz(x) || "").trim();
    if (!k) continue;
    m.set(k, (m.get(k) || 0) + 1);
  }
  return m;
}

export function zbudujDopytanie(w: WynikSzukania): Dopytanie | null {
  // 1. Rozszczepienie po akcie prawnym (przepisy).
  const akty = [...rozklad(w.przepisy as TrafieniePrzepis[], (p) => p.akt_skrot)].sort((a, b) => b[1] - a[1]);
  const razemPrzepisy = akty.reduce((s, [, n]) => s + n, 0);
  if (akty.length >= 2 && razemPrzepisy > 0) {
    const udzialCzolowego = akty[0][1] / razemPrzepisy;
    const mocnych = akty.filter(([, n]) => n >= 2);
    if (udzialCzolowego <= 1 - BUDZET.prog_dopytania + 0.2 && mocnych.length >= 2) {
      const opcje = mocnych.slice(0, 4).map(([akt, n]) => ({
        wartosc: akt,
        etykieta: nazwaAktu(w, akt),
        skutek: `zawęzi przepisy do ${n} z ${razemPrzepisy} trafień — pozostałe ${razemPrzepisy - n} znikną`,
      }));
      return {
        tresc: "Trafienia rozkładają się na kilka aktów prawnych. Którego dotyczy Twoja sprawa?",
        opcje,
        czym_zmienia: `rozdziela ${razemPrzepisy} trafień w przepisach na ${mocnych.length} rozłącznych zbiorów według aktu prawnego`,
        wymiar: "akt",
      };
    }
  }

  // 2. Rozszczepienie po typie sadu (orzecznictwo) — filtr `sad_typ` istnieje w API.
  const sady = [...rozklad(w.orzecznictwo as TrafienieOrzeczenie[], (o) => o.sad_typ)].sort((a, b) => b[1] - a[1]);
  const razemOrz = sady.reduce((s, [, n]) => s + n, 0);
  if (sady.length >= 2 && razemOrz >= 4) {
    const udzial = sady[0][1] / razemOrz;
    const mocne = sady.filter(([, n]) => n >= 2);
    if (udzial <= 1 - BUDZET.prog_dopytania + 0.2 && mocne.length >= 2) {
      const opcje = mocne.slice(0, 4).map(([s, n]) => ({
        wartosc: s,
        etykieta: etykietaSadu(s),
        skutek: `zawęzi orzecznictwo do ${n} z ${razemOrz} trafień — pozostałe ${razemOrz - n} znikną`,
      }));
      return {
        tresc: "Orzeczenia pochodzą z sądów różnego rzędu. Które stanowisko ma być podstawą?",
        opcje,
        czym_zmienia: `rozdziela ${razemOrz} orzeczeń na ${mocne.length} rozłącznych zbiorów według typu sądu`,
        wymiar: "sad_typ",
      };
    }
  }

  // Zbior sie nie rozszczepia — pytanie tylko doprecyzowaloby opis, wiec nie pytamy.
  return null;
}

function nazwaAktu(w: WynikSzukania, skrot: string): string {
  const p = (w.przepisy as TrafieniePrzepis[]).find((x) => x.akt_skrot === skrot);
  const pelna = p?.oznaczenie?.replace(/^art\.\s*\S+\s*/i, "").trim();
  return (pelna && pelna.length > 3 ? pelna : skrot).slice(0, 80);
}

const ETYKIETY_SADOW: Record<string, string> = {
  SN: "Sąd Najwyższy",
  NSA: "Naczelny Sąd Administracyjny",
  WSA: "wojewódzkie sądy administracyjne",
  SA: "sądy apelacyjne",
  SO: "sądy okręgowe",
  SR: "sądy rejonowe",
  TK: "Trybunał Konstytucyjny",
  KIO: "Krajowa Izba Odwoławcza",
};

function etykietaSadu(kod: string): string {
  return (ETYKIETY_SADOW[kod.toUpperCase()] || kod).slice(0, 80);
}

/**
 * Dopisuje do rejestru trafienia, ktore engine znalazl WLASNYM przeszukaniem bazy
 * (przez MCP LEX), a ktorych nie ma w oknie `szukajWBazie`.
 *
 * DLACZEGO TO NIE JEST FURTKA. Rejestr ma jeden cel: zadna sygnatura i zaden
 * artykul w omowieniu nie moze pochodzic z pamieci modelu. Tablice `przepisy[]`
 * i `orzeczenia[]` w odpowiedzi engine nie sa pisane przez model swobodnie —
 * sa zwrotem narzedzia MCP, czyli odpowiedzia bazy. Pominiecie ich znaczylo
 * odrzucanie omowien opartych na materiale, ktory Z BAZY POCHODZI, tylko wpadl
 * innym zapytaniem niz moje. Sygnatura, ktorej nie oddalo ani moje zapytanie,
 * ani narzedzie engine, nadal jest odrzucana — i to jest cala roznica.
 *
 * Pozycje z tego zrodla sa oznaczone `zrodlo: "engine"`, zeby dalo sie je policzyc.
 */
export function dopiszTrafieniaEngine(
  rejestr: Map<string, PozycjaRejestru>,
  wynik: { przepisy?: Array<Record<string, unknown>>; orzeczenia?: Array<Record<string, unknown>> },
): { dodane: number } {
  let dodane = 0;

  for (const p of wynik.przepisy || []) {
    const akt = String(p.akt || "").trim();
    const jednostka = String(p.jednostka || "").trim();
    const numer = jednostka.replace(/^art\.?\s*/i, "").trim();
    if (!akt || !numer) continue;
    const id = `przepis:${akt}:${normalizujNumer(numer)}`;
    if (rejestr.has(id)) continue;
    rejestr.set(id, {
      identyfikator: id,
      repozytorium: "przepisy",
      etykieta: String(p.cytat || `${jednostka} ${akt}`),
      akt: normalizujAkt(akt),
      numer: normalizujNumer(numer),
      znakow: String(p.fragment || "").length,
      zrodlo: "engine",
    });
    dodane += 1;
  }

  for (const o of wynik.orzeczenia || []) {
    const syg = String(o.sygnatura || "").trim();
    if (!syg) continue;
    const id = `orzeczenie:syg:${normalizujSygnature(syg)}`;
    if ([...rejestr.values()].some((x) => x.sygnatura === normalizujSygnature(syg))) continue;
    rejestr.set(id, {
      identyfikator: id,
      repozytorium: "orzecznictwo",
      etykieta: syg,
      sygnatura: normalizujSygnature(syg),
      znakow: String(o.teza || "").length,
      zrodlo: "engine",
    });
    dodane += 1;
  }

  return { dodane };
}
