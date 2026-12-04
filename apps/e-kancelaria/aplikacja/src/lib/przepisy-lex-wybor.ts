// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Wybór orzeczeń do stron /przepisy z danych bazy Danaco LEX: czysta logika, bez sieci i modelu.
// Z tezy bierzemy dosłowny początek (jedno–dwa zdania), nigdy parafrazę; uszkodzone tezy i sentencje odpadają.

export type RodzajTezy = "redakcyjna" | "wyprowadzona";

export type KandydatOrzeczenia = {
  id: number;
  sygnatura: string;
  sad: string | null;
  sadTyp: string | null;
  rodzaj: string | null;
  data: string | null;
  dataPewna: boolean;
  stanTezy: string | null; // z-teza | z-autoteza | bez-tezy
  tezy: string[];
  /** Wielkość linii orzeczniczej, której orzeczenie jest wiodące. */
  liniaOrzeczen?: number | null;
  liniaUgruntowana?: boolean;
};

export type WybraneOrzeczenie = {
  kandydat: KandydatOrzeczenia;
  fragment: string;
  rodzajTezy: RodzajTezy;
  wiodace: boolean;
  wzmiankaWTezie: boolean;
};

export const DOPUSZCZONE_SADY = ["SN", "SA", "NSA", "WSA"] as const;

const RANGA_SADU: Record<string, number> = { SN: 0, NSA: 0, SA: 1, WSA: 1 };

const GORNE = "⁰¹²³⁴⁵⁶⁷⁸⁹";

const SKROTY_BEZ_KONCA = new Set([
  "art", "ust", "pkt", "poz", "nr", "tj", "np", "tzw", "itp", "itd", "ww", "por", "zob", "zd", "lit", "cz", "t", "s",
  "sygn", "akt", "dz", "u", "in", "m", "pl", "ul", "al", "św", "dr", "prof", "mgr", "ok", "ur", "tzn", "wg", "ks",
]);

const KODEKSY: Record<string, string> = {
  "kodeks-cywilny": "(?:k\\.?\\s?c\\.?|kodeks\\w*\\s+cywiln\\w+)",
  "kodeks-postepowania-cywilnego": "(?:k\\.?\\s?p\\.?\\s?c\\.?|kodeks\\w*\\s+postępowania\\s+cywilnego)",
  "kodeks-karny": "(?:k\\.?\\s?k\\.?|kodeks\\w*\\s+karn\\w+)",
  "kodeks-pracy": "(?:k\\.?\\s?p\\.?|kodeks\\w*\\s+pracy)",
  "kodeks-rodzinny-i-opiekunczy": "(?:k\\.?\\s?r\\.?\\s?o\\.?|kodeks\\w*\\s+rodzinn\\w+)",
  "kodeks-postepowania-administracyjnego": "(?:k\\.?\\s?p\\.?\\s?a\\.?|kodeks\\w*\\s+postępowania\\s+administracyjnego)",
};

export function czyscTeze(tekst: string | null | undefined): string {
  return String(tekst ?? "")
    .replace(/[\uE000-\uF8FF]/g, "")
    .replace(/\s*\n\s*/g, " ")
    .replace(/(\p{Ll}{3,})([.;:])(\p{L})/gu, "$1$2 $3")
    .replace(/(\p{Ll}{3,}),(\p{Ll})/gu, "$1, $2")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Znaczniki składu albo wyrazy sklejone w źródle (np. „aktualnaKwalifikacji”). */
export function czyTezaUszkodzona(tekst: string): boolean {
  if (/\||\bTEZA\b|\{|\}|\[\.\.\.\]|<[a-z]+>/.test(tekst)) return true;
  if (/[a-ząćęłńóśźż][A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]/.test(tekst)) return true;
  if (/[A-ZĄĆĘŁŃÓŚŹŻ]{7,}/.test(tekst)) return true;
  if (/Dz\.\s?U\.|jedn\.\s?tekst|\bt\.j\./i.test(tekst)) return true;
  return tekst.split(/\s+/).some((w) => w.replace(/[^\p{L}]/gu, "").length > 24);
}

/** Dzieli na zdania; nie rozcina po skrótach typu „art.”, „ust.”. */
export function podzielNaZdania(tekst: string): string[] {
  const t = czyscTeze(tekst);
  const zdania: string[] = [];
  let poczatek = 0;
  const re = /[.!?]["”)\]]*\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ„"“(\d])/g;
  for (let m = re.exec(t); m; m = re.exec(t)) {
    const przed = t.slice(poczatek, m.index + 1);
    const ostatni = (przed.match(/([\p{L}.]+)\.$/u)?.[1] ?? "").toLowerCase().replace(/\./g, "");
    const nastepny = t[m.index + m[0].length] ?? "";
    const cyfraNastepna = /\d/.test(nastepny);
    if (SKROTY_BEZ_KONCA.has(ostatni) && (cyfraNastepna || ostatni !== "r")) continue;
    if (cyfraNastepna && /\b(?:art|ust|pkt|poz|nr|§)\.?$/i.test(przed.trim().replace(/\.$/, ""))) continue;
    zdania.push(przed.trim());
    poczatek = m.index + m[0].length;
  }
  const reszta = t.slice(poczatek).trim();
  if (reszta) zdania.push(reszta);
  return zdania;
}

export function czySentencja(tekst: string): boolean {
  const t = tekst.trim().toLowerCase();
  return /^(oddala|oddalono|uwzględnia|uwzględnił|zasądza|zasądzono|umarza|umorzono|zmienia|zmieniono|uchyla|uchylono|odrzuca|odrzucono|nietezowane|brak tezy|oddalenie|uwzględnienie|zmiana|uchylenie)\b/.test(t)
    || /^(pozostawia|stwierdza|nakazuje|ustala|rozstrzyga)\b/.test(t);
}

/** Początek zdania odsyłający do kontekstu, którego w cytacie nie ma („Taki ...”, „Natomiast ...”). */
export function czyZalezyOdKontekstu(tekst: string): boolean {
  return /^(taki|takie|takiego|takim|takiej|tak|ten|ta|to|te|tych|tego|temu|tym|powyższ\w*|wskazan\w*|jednak|jednakże|natomiast|ponadto|zatem|dlatego|stąd|również|także|oraz|lub|albo|i|a|w takim|w tym|z tego|z tych|przy tym|zarazem|ewentualn\w*)\b/i.test(tekst.trim());
}

const SLOWA_FUNKCYJNE = new Set([
  "który", "która", "które", "której", "którego", "którym", "których", "przez", "dla", "oraz", "albo", "jego", "jej", "ich",
  "jest", "są", "być", "nie", "tylko", "także", "również", "jeżeli", "jeśli", "gdy", "kiedy", "przy", "przed", "przepis",
  "przepisu", "przepisy", "sąd", "sądu", "sądem", "strona", "strony", "sprawie", "sprawy", "podstawie", "wyroku",
]);

/** Rdzenie (pięć pierwszych liter) słów o treści; porównanie tezy z brzmieniem przepisu. */
export function rdzenieTematyczne(tekst: string): Set<string> {
  const wynik = new Set<string>();
  for (const w of tekst.toLowerCase().replace(/[^\p{L}\s]/gu, " ").split(/\s+/)) {
    if (w.length >= 5 && !SLOWA_FUNKCYJNE.has(w)) wynik.add(w.slice(0, 5));
  }
  return wynik;
}

export function wspolneRdzenie(teza: string, tekstPrzepisu: string): number {
  const przepis = rdzenieTematyczne(tekstPrzepisu.replace(/^\s*Art\.[^.]*\./, ""));
  let n = 0;
  for (const r of rdzenieTematyczne(teza)) if (przepis.has(r)) n++;
  return n;
}

const WYRAZY = (tekst: string) => tekst.toLowerCase().replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter((w) => w.length >= 2);

const CZESTE = 4;

/**
 * Skutki sklejenia i rozcięcia wierszy w źródle, wykrywane częstością wyrazów w całym zbiorze tez: wyraz złożony
 * z dwóch częstszych wyrazów („byćwykazane”), wyraz rozcięty na dwa człony („narus zenie”), forma na „się”
 * i bardzo długi wyraz występujący raz.
 */
export function maWyrazPodejrzany(tekst: string, czestosc: Map<string, number> | undefined): boolean {
  if (!czestosc) return false;
  const f = (w: string) => czestosc.get(w) ?? 0;
  const wyrazy = WYRAZY(tekst);
  for (let i = 0; i < wyrazy.length; i++) {
    const w = wyrazy[i];
    if (w.length >= 17 && f(w) <= 1) return true;
    if (w.length >= 6 && w.endsWith("się")) return true;
    if (w.length >= 4 && f(w) <= 3 && /[wzioua]$/.test(w) && f(w.slice(0, -1)) >= 30) return true;
    if (w.length >= 5 && f(w) <= 3) {
      for (let c = 3; c <= w.length - 3; c++) {
        const lewy = f(w.slice(0, c));
        const prawy = f(w.slice(c));
        if (lewy >= CZESTE && prawy >= CZESTE && f(w) < Math.min(lewy, prawy)) return true;
      }
    }
    const nastepny = wyrazy[i + 1];
    if (nastepny && nastepny.length <= 5 && f(nastepny) <= 20 && f(w + nastepny) >= 2 && f(w + nastepny) > f(nastepny)) return true;
  }
  return false;
}

export function policzWyrazy(teksty: string[], czestosc = new Map<string, number>()): Map<string, number> {
  for (const t of teksty) for (const w of WYRAZY(t)) czestosc.set(w, (czestosc.get(w) ?? 0) + 1);
  return czestosc;
}

export type OpcjeFragmentu = { minZnakow?: number; maksZnakow?: number; maksZdan?: number };

/**
 * Dosłowny początek tezy: jedno zdanie, a gdy krótkie — dwa. Wariant z uszkodzonym wyrazem odpada (wtedy próbujemy
 * krótszego); null, gdy teza nie nadaje się do cytatu.
 */
export function fragmentTezy(
  teza: string | null | undefined,
  opcje: OpcjeFragmentu & { czestosc?: Map<string, number> } = {},
): string | null {
  const { minZnakow = 70, maksZnakow = 460, maksZdan = 2, czestosc } = opcje;
  const t = czyscTeze(teza);
  if (t.length < minZnakow || czyTezaUszkodzona(t) || czySentencja(t) || czyZalezyOdKontekstu(t)) return null;
  if (!/^[A-ZĄĆĘŁŃÓŚŹŻ„"“(]/.test(t)) return null;
  const zdania = podzielNaZdania(t);
  if (!zdania.length || zdania[0].length > maksZnakow) return null;
  const warianty = [zdania[0]];
  for (let i = 1; i < Math.min(zdania.length, maksZdan) && warianty[warianty.length - 1].length < 150; i++) {
    const dalej = `${warianty[warianty.length - 1]} ${zdania[i]}`;
    if (dalej.length > maksZnakow) break;
    warianty.push(dalej);
  }
  const dobre = warianty.filter((w) => w.length >= minZnakow && /[.!?]["”)]?$/.test(w) && !maWyrazPodejrzany(w, czestosc));
  if (!dobre.length) return null;
  // Gdy pełniejszy wariant jest czysty, bierzemy go; krótszy tylko wtedy, gdy drugie zdanie psuje cytat.
  return dobre[dobre.length - 1];
}

/** Wzór wzmianki o artykule w tezie, np. „art. 415 § 1 k.c.”, „art. 480² k.p.c.”. */
export function wzorArtykulu(slugAktu: string, numerKanon: string): RegExp | null {
  const kodeks = KODEKSY[slugAktu];
  const m = /^(\d+)(?:\^(\d+))?([a-z]*)$/i.exec(numerKanon.replace(/\((\w+)\)/g, "^$1"));
  if (!kodeks || !m) return null;
  const [, num, indeks, litera] = m;
  let numer: string;
  if (indeks) {
    const gorne = [...indeks].map((c) => GORNE[Number(c)]).join("");
    numer = `${num}(?:\\s?\\^?\\(?\\[?${indeks}\\]?\\)?|${gorne}|${indeks})`;
  } else {
    numer = `${num}${litera}`;
  }
  return new RegExp(
    `art\\.?\\s*${numer}(?![\\d\\p{L}])(?:\\s*§\\s*\\d+\\p{L}*)?(?:\\s*(?:pkt\\s*\\d+\\s*)?(?:i|oraz|-|,)\\s*(?:art\\.?\\s*)?\\d+\\p{L}*)*\\s*(?:ust\\.\\s*\\d+\\s*)?${kodeks}(?![\\p{L}])`,
    "iu",
  );
}

export function rodzajTezy(stanTezy: string | null | undefined): RodzajTezy | null {
  if (stanTezy === "z-teza") return "redakcyjna";
  if (stanTezy === "z-autoteza") return "wyprowadzona";
  return null;
}

export type OpcjeWyboru = {
  slugAktu: string;
  numerKanon: string;
  maks?: number;
  /** Sygnatury wyłączone ręcznie (scripts/przepisy-lex-wyjatki.json). */
  wylacz?: string[];
  /** Sygnatury wskazane ręcznie; wchodzą na początek, jeśli są w puli i mają nadającą się tezę. */
  wybierz?: string[];
  /** Brzmienie przepisu: orzeczenie bez wzmianki o przepisie musi mieć z nim wspólną treść. */
  tekstPrzepisu?: string;
  minWspolnych?: number;
  /** Częstość długich wyrazów w zbiorze tez (wykrywanie sklejeń). */
  czestosc?: Map<string, number>;
};

const normSygnatury = (s: string) => s.replace(/\s+/g, " ").trim().toUpperCase();
const klucz = (k: KandydatOrzeczenia) => normSygnatury(k.sygnatura);

export function ocenKandydatow(kandydaci: KandydatOrzeczenia[], opcje: OpcjeWyboru): WybraneOrzeczenie[] {
  const minWspolnych = opcje.minWspolnych ?? 3;
  const wzor = wzorArtykulu(opcje.slugAktu, opcje.numerKanon);
  const wylaczone = new Set((opcje.wylacz ?? []).map(normSygnatury));
  const wskazane = (opcje.wybierz ?? []).map(normSygnatury);
  const widziane = new Set<string>();
  const ocenione: WybraneOrzeczenie[] = [];

  for (const k of kandydaci) {
    if (!k.sygnatura || !k.data || !k.sadTyp || !(DOPUSZCZONE_SADY as readonly string[]).includes(k.sadTyp)) continue;
    if (wylaczone.has(klucz(k)) || widziane.has(klucz(k))) continue;
    const rodzaj = rodzajTezy(k.stanTezy);
    if (!rodzaj) continue;
    const wiodace = Boolean(k.liniaOrzeczen);
    const reczne = wskazane.includes(klucz(k));
    for (const teza of k.tezy) {
      const fragment = fragmentTezy(teza, { czestosc: reczne ? undefined : opcje.czestosc });
      if (!fragment) continue;
      const wzmianka = wzor ? wzor.test(fragment) || wzor.test(czyscTeze(teza)) : false;
      const zgodna = opcje.tekstPrzepisu ? wspolneRdzenie(fragment, opcje.tekstPrzepisu) >= minWspolnych : true;
      if (!reczne && !wzmianka && !zgodna) continue;
      if (!reczne && !wiodace && !wzmianka) continue;
      widziane.add(klucz(k));
      ocenione.push({ kandydat: k, fragment, rodzajTezy: rodzaj, wiodace, wzmiankaWTezie: wzmianka });
      break;
    }
  }

  const nazwaFragmentu = new Set<string>();
  return ocenione.filter((o) => {
    const t = o.fragment.toLowerCase();
    if (nazwaFragmentu.has(t)) return false;
    nazwaFragmentu.add(t);
    return true;
  });
}

/** Do czterech orzeczeń; gdy wskazano sygnatury ręcznie, wybór kończy się na nich. */
export function wybierzOrzeczenia(kandydaci: KandydatOrzeczenia[], opcje: OpcjeWyboru): WybraneOrzeczenie[] {
  const maks = opcje.maks ?? 4;
  const wskazane = (opcje.wybierz ?? []).map(normSygnatury);
  const ocenione = ocenKandydatow(kandydaci, opcje);
  const poReczne = (o: WybraneOrzeczenie) => wskazane.indexOf(klucz(o.kandydat));
  const reczne = ocenione.filter((o) => poReczne(o) >= 0).sort((a, b) => poReczne(a) - poReczne(b));
  const pozostale = ocenione.filter((o) => poReczne(o) < 0);
  const wiodace = pozostale
    .filter((o) => o.wiodace)
    .sort((a, b) =>
      Number(b.wzmiankaWTezie) - Number(a.wzmiankaWTezie)
      || (b.kandydat.liniaOrzeczen ?? 0) - (a.kandydat.liniaOrzeczen ?? 0));
  const inne = pozostale
    .filter((o) => !o.wiodace)
    .sort((a, b) =>
      (RANGA_SADU[a.kandydat.sadTyp ?? ""] ?? 9) - (RANGA_SADU[b.kandydat.sadTyp ?? ""] ?? 9)
      || Number(a.rodzajTezy === "wyprowadzona") - Number(b.rodzajTezy === "wyprowadzona")
      || String(b.kandydat.data).localeCompare(String(a.kandydat.data)));

  if (opcje.wybierz) return reczne.slice(0, maks);
  const wynik: WybraneOrzeczenie[] = [...reczne];
  const dekady = new Set<string>();
  const dodaj = (o: WybraneOrzeczenie, odrebnaDekada: boolean) => {
    const dekada = `${o.kandydat.sadTyp}-${String(o.kandydat.data).slice(0, 3)}`;
    if (odrebnaDekada && dekady.has(dekada)) return;
    dekady.add(dekada);
    wynik.push(o);
  };
  for (const o of wiodace) if (wynik.length < 2) dodaj(o, true);
  for (const o of inne) if (wynik.length < 3) dodaj(o, false);
  for (const o of [...wiodace, ...inne]) {
    if (wynik.length >= maks) break;
    if (!wynik.includes(o)) wynik.push(o);
  }
  return wynik.slice(0, maks);
}
