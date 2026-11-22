// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Walidator U2 i zlozenie omowienia w schemat wyjscia.
//
// kontrakt.json -> walidator_u2 i schemat_analizy. Objetosc 4-6 zdan jest wymuszona
// SCHEMATEM (4 sekcje obowiazkowe + 2 warunkowe, po jednym zdaniu), nie promptem.
// Zbior dozwolony to rejestr serwerowy zbudowany z odpowiedzi bazy — deklaracja
// modelu nie ma tu nic do rzeczy.

import type { Analiza, Przypis, SekcjaZPrzypisem } from "@/lib/rozmowa-kontrakt";
import { normalizujNumer, normalizujSygnature, type PozycjaRejestru } from "@/lib/rozmowa-rejestr";
import type { ZdanieEngine } from "@/lib/lex-analysis-client";

// kontrakt.json -> walidator_u2.wzorce (przepisane jeden do jednego).
const WZ_SYGNATURA_PL =
  /(?<![\w/–-])(?:[IVXLC]{1,4}[  ]+)?[A-ZĄĆĘŁŃÓŚŹŻ][A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]{0,4}(?:[  ]*\/[  ]*[A-ZĄĆĘŁŃÓŚŹŻ][A-Za-ząćęłńóśźż]{0,3})?[  ]+\d{1,5}\/\d{2,4}(?![\w/])/g;
const WZ_SYGNATURA_UE = /\bC[-‑–]\d{1,4}\/\d{2}\b/g;
const WZ_ARTYKUL =
  /art(?:\.|yku[łl](?:u|em|owi|ach|y|e|ów)?)?[  ]*(\d{1,4})(?:[  ]*(?:\((\d{1,2})\)|\^(\d{1,2})|([¹²³⁴⁵⁶⁷⁸⁹⁰]+)))?([a-z](?![a-ząćęłńóśźż]))?/gi;

const ZWROTY_ASEKURACYJNE = [
  "zależy od okoliczności",
  "warto skonsultować",
  "zaleca się konsultacj",
  "każdy przypadek jest inny",
  "trudno jednoznacznie",
  "może się okazać",
  "w zależności od sytuacji",
  "należy rozważyć",
  "wskazane jest zasięgnięcie",
];

/** Ile znakow przed artykulem szukamy nazwy aktu (kontrakt: okno_aktu_znakow). */
const OKNO_AKTU = 60;

export type Naruszenie =
  | "sygnatura_spoza_zbioru"
  | "artykul_spoza_zbioru"
  | "artykul_bez_aktu"
  | "przypis_spoza_rejestru"
  | "brak_przypisu"
  | "zwrot_asekuracyjny"
  | "brak_wartosci_liczbowej"
  | "usrednienie_rozbieznosci"
  | "budzet_nieoznaczony"
  | "przekroczona_granica_u5";

export interface WynikWalidacji {
  przeszla: boolean;
  naruszenia: Array<{ kod: Naruszenie; szczegol: string }>;
}

/** Sygnatura zapisana w tekscie — po normalizacji kontraktowej. */
function sygnaturyZTekstu(t: string): string[] {
  const out: string[] = [];
  for (const m of t.matchAll(WZ_SYGNATURA_PL)) out.push(normalizujSygnature(m[0]));
  for (const m of t.matchAll(WZ_SYGNATURA_UE)) out.push(normalizujSygnature(m[0]));
  return out;
}

/** Artykuly z tekstu wraz z nazwa aktu odczytana z okna po prawej stronie. */
function artykulyZTekstu(t: string): Array<{ numer: string; okno: string }> {
  const out: Array<{ numer: string; okno: string }> = [];
  for (const m of t.matchAll(WZ_ARTYKUL)) {
    const indeks = m[2] || m[3] || (m[4] ? normalizujNumer(m[4]).replace("^", "") : "");
    const numer = normalizujNumer(m[1] + (indeks ? `^${indeks}` : "") + (m[5] || ""));
    const od = (m.index ?? 0) + m[0].length;
    out.push({ numer, okno: t.slice(od, od + OKNO_AKTU) });
  }
  return out;
}

function maWartoscLiczbowa(t: string): boolean {
  // Numer jednostki redakcyjnej („art. 646", „§ 2", „ust. 3", „pkt 1") NIE jest
  // wartoscia liczbowa zdania — to oznaczenie przepisu. Tak samo sygnatura
  // („III CSK 357/06"). Bez tego wyciecia kazde zdanie z przypisem przechodzilo
  // kontrole terminu, bo `\d` trafialo w numer artykulu.
  const bezOznaczen = t
    .replace(WZ_SYGNATURA_PL, " ")
    .replace(WZ_SYGNATURA_UE, " ")
    .replace(/art(?:\.|yku[łl]\w*)?[  ]*\d{1,4}[a-z]?(?:[  ]*(?:\(\d{1,2}\)|\^\d{1,2}|[¹²³⁴⁵⁶⁷⁸⁹⁰]+))?/gi, " ")
    .replace(/(?:§|ust\.|pkt|lit\.|poz\.|nr)[  ]*\d{1,4}/gi, " ");
  return (
    /\d/.test(bezOznaczen) ||
    /\b(dwóch|trzech|czterech|pięciu|sześciu|siedmiu|ośmiu|dziewięciu|dziesięciu|dwa|trzy|cztery|pięć|sześć|dziesięć|dwuletni\w*|trzyletni\w*|roczn\w*|miesięczn\w*)\b/i.test(bezOznaczen)
  );
}

function mowiOWartosci(t: string): boolean {
  return /\b(termin\w*|przedawni\w*|kwot\w*|opłat\w*|odsetk\w*|w\s+ciągu|w\s+terminie|do\s+dnia|z\s+upływem)\b/i.test(t);
}

/**
 * Sprawdza jedno zdanie z omowienia wobec rejestru trafien sesji.
 * Zwraca liste naruszen — kazde naruszenie jest twarde (kontrakt: wszystkie_naruszenia_twarde).
 */
export function sprawdzZdanie(
  zdanie: string,
  przypisy: Przypis[],
  rejestr: Map<string, PozycjaRejestru>,
  wymagaPrzypisu: boolean,
): Array<{ kod: Naruszenie; szczegol: string }> {
  const n: Array<{ kod: Naruszenie; szczegol: string }> = [];
  const dozwoloneSyg = new Set<string>();
  const dozwoloneArt = new Set<string>();
  const akty = new Set<string>();
  for (const p of rejestr.values()) {
    if (p.sygnatura) dozwoloneSyg.add(p.sygnatura);
    if (p.akt && p.numer) {
      dozwoloneArt.add(`${p.akt}|${p.numer}`);
      akty.add(p.akt);
    }
  }

  if (wymagaPrzypisu && przypisy.length === 0) {
    n.push({ kod: "brak_przypisu", szczegol: zdanie.slice(0, 80) });
  }
  for (const p of przypisy) {
    if (!rejestr.has(p.trafienie)) {
      n.push({ kod: "przypis_spoza_rejestru", szczegol: p.trafienie });
    }
  }

  for (const s of sygnaturyZTekstu(zdanie)) {
    if (!dozwoloneSyg.has(s)) n.push({ kod: "sygnatura_spoza_zbioru", szczegol: s });
  }

  for (const a of artykulyZTekstu(zdanie)) {
    // Nazwa aktu musi stac obok numeru; sam „art. 118" bez aktu jest naruszeniem.
    // Sprawdzamy WSZYSTKIE akty pasujace do okna, nie tylko pierwszy: ten sam akt
    // stoi w rejestrze raz jako skrot bazy („KC"), raz jako nazwa pelna z engine
    // („Kodeks cywilny"), a artykul moze byc obecny tylko pod jedna z tych postaci.
    const pasujace = [...akty].filter((akt) => pasujeNazwa(a.okno, akt));
    if (!pasujace.length) {
      n.push({ kod: "artykul_bez_aktu", szczegol: `art. ${a.numer}` });
      continue;
    }
    if (!pasujace.some((akt) => dozwoloneArt.has(`${akt}|${a.numer}`))) {
      n.push({ kod: "artykul_spoza_zbioru", szczegol: `art. ${a.numer} ${pasujace[0]}` });
    }
  }

  const male = zdanie.toLowerCase();
  for (const z of ZWROTY_ASEKURACYJNE) {
    if (male.includes(z)) n.push({ kod: "zwrot_asekuracyjny", szczegol: z });
  }

  if (mowiOWartosci(zdanie) && !maWartoscLiczbowa(zdanie)) {
    n.push({ kod: "brak_wartosci_liczbowej", szczegol: zdanie.slice(0, 80) });
  }

  // Granica U5: model ustala stan prawny, nie stosuje prawa do sytuacji pytajacego.
  if (/\b(w\s+(?:pana|pani|państwa|twojej|pańskiej)\s+(?:sprawie|przypadku)|powinien\s+pan|powinna\s+pani|radzę|proponuję\s+złożyć|należy\s+złożyć\s+pozew)\b/i.test(zdanie)) {
    n.push({ kod: "przekroczona_granica_u5", szczegol: zdanie.slice(0, 80) });
  }

  return n;
}

// Nazwa aktu stoi w kotwicy w postaci pelnej i ODMIENIONEJ („Kodeksu cywilnego"),
// a w rejestrze raz jako skrot z bazy („KC"), raz jako nazwa pelna z engine
// („Kodeks cywilny"). Dlatego porownujemy RDZENIE slow, a nie cale wyrazy —
// inaczej „Kodeksu" nigdy nie zrownaloby sie z „Kodeks".
//
// Mapa skrotow sluzy WYLACZNIE rozpoznaniu. Na ekranie stoi zawsze pelna nazwa
// (decyzja Operatora z 05.09.2026: zero skrotow w tresci).
const PELNE_NAZWY: Record<string, RegExp> = {
  KC: /kodeks\w*\s+cywiln\w*/i,
  KPC: /kodeks\w*\s+post[ęe]powania\s+cywiln\w*/i,
  KK: /kodeks\w*\s+karn\w*/i,
  KPK: /kodeks\w*\s+post[ęe]powania\s+karn\w*/i,
  KP: /kodeks\w*\s+pracy/i,
  KSH: /kodeks\w*\s+sp[óo][łl]ek\s+handlow\w*/i,
  KRO: /kodeks\w*\s+rodzinn\w*/i,
  OP: /ordynacj\w*\s+podatkow\w*/i,
  KPA: /kodeks\w*\s+post[ęe]powania\s+administracyjn\w*/i,
};

const OGONKI: Record<string, string> = {
  ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z",
};

function bezOgonkow(t: string): string {
  return t.toLowerCase().replace(/[ąćęłńóśźż]/g, (z) => OGONKI[z] ?? z);
}

/** Rdzen slowa: pierwsze pięć znaków bez ogonków. Tyle wystarcza, żeby
 *  „kodeksu" i „kodeks" zrównały się, a „kodeks" i „konstytucja" nie. */
function rdzen(slowo: string): string {
  return bezOgonkow(slowo).replace(/[^a-z0-9]/g, "").slice(0, 5);
}

function pasujeNazwa(okno: string, akt: string): boolean {
  const a = akt.trim();
  if (!a) return false;
  // Skrót z bazy (jedno słowo, same wielkie litery) — przez mapę albo dosłownie.
  if (!/\s/.test(a) && a === a.toUpperCase()) {
    const wz = PELNE_NAZWY[a.toUpperCase()];
    if (wz && wz.test(okno)) return true;
    return bezOgonkow(okno).includes(bezOgonkow(a));
  }
  // Nazwa pełna — każde znaczące słowo musi mieć swój rdzeń w oknie.
  const oknoRdzenie = bezOgonkow(okno).split(/[^a-z0-9]+/).filter(Boolean).map((w) => w.slice(0, 5));
  const slowa = a.split(/\s+/).filter((w) => w.length > 2).map(rdzen).filter(Boolean);
  if (!slowa.length) return false;
  return slowa.every((w) => oknoRdzenie.includes(w));
}

// ─── Zlozenie omowienia w schemat wyjscia ───────────────────────────────

/** Dopasowuje kotwice engine do identyfikatora z rejestru. */
function przypisZKotwicy(kotwica: string, rejestr: Map<string, PozycjaRejestru>): Przypis | null {
  const syg = sygnaturyZTekstu(kotwica)[0];
  if (syg) {
    for (const p of rejestr.values()) if (p.sygnatura === syg) return { nr: 0, trafienie: p.identyfikator };
  }
  const art = artykulyZTekstu(kotwica)[0];
  if (art) {
    for (const p of rejestr.values()) {
      if (!p.akt || !p.numer || p.numer !== art.numer) continue;
      if (pasujeNazwa(kotwica, p.akt)) return { nr: 0, trafienie: p.identyfikator };
    }
  }
  return null;
}

const PUSTA: SekcjaZPrzypisem = { zdanie: "", przypisy: [] };
export const ZDANIE_BRAK_ORZECZEN = "W materiale zwróconym przez bazę nie ma orzeczeń dotyczących tej kwestii.";

/** Rejestr sesji bez żadnej sygnatury (ani z okna wyszukiwania, ani z narzędzia engine). */
function bezOrzeczen(rejestr: Map<string, PozycjaRejestru>): boolean {
  return ![...rejestr.values()].some((p) => p.sygnatura);
}

/**
 * Sklada zdania engine w szesc sekcji schematu. Przydzial nie jest losowy:
 * zdanie z kotwica do orzeczenia idzie do sekcji `orzecznictwo`, zdanie
 * warunkowe (od / jezeli / chyba ze) do sekcji `warunek`, pierwsze zdanie
 * twierdzace do `ustalenie`, kolejne z kotwica do przepisu do `podstawa`.
 */
export function zlozAnalize(
  zdania: ZdanieEngine[],
  rejestr: Map<string, PozycjaRejestru>,
  opcje: { budzetNiepelny: boolean; brakiRepozytoriow: string[]; kierunek: string | null },
): { analiza: Analiza; rejestr_przypisow: Przypis[] } {
  const rejestrPrzypisow: Przypis[] = [];
  let licznik = 0;
  const przypisz = (kotwica: string): Przypis[] => {
    const p = przypisZKotwicy(kotwica, rejestr);
    if (!p) return [];
    const istnieje = rejestrPrzypisow.find((x) => x.trafienie === p.trafienie);
    if (istnieje) return [istnieje];
    const nowy = { nr: ++licznik, trafienie: p.trafienie };
    rejestrPrzypisow.push(nowy);
    return [nowy];
  };

  const zdaniaZP = zdania
    .filter((z) => (z.zdanie || "").trim().length >= 20)
    .map((z) => ({ tekst: z.zdanie.trim(), przypisy: przypisz(z.kotwica || ""), kotwica: z.kotwica || "" }));

  const doOrzecznictwa = zdaniaZP.find((z) =>
    z.przypisy.some((p) => rejestr.get(p.trafienie)?.repozytorium === "orzecznictwo"),
  );
  const reszta = zdaniaZP.filter((z) => z !== doOrzecznictwa);
  const doWarunku = reszta.find((z) => /\b(jeżeli|jeśli|o ile|chyba że|pod warunkiem|od dnia, w którym|a jeżeli)\b/i.test(z.tekst));
  const reszta2 = reszta.filter((z) => z !== doWarunku);

  const ustalenie = reszta2[0];
  const podstawa = reszta2[1];

  const sek = (z: typeof zdaniaZP[number] | undefined): SekcjaZPrzypisem =>
    z ? { zdanie: dopelnijKropke(z.tekst), przypisy: z.przypisy } : PUSTA;
  const sekcjaOrzecznictwa = doOrzecznictwa ? sek(doOrzecznictwa)
    : bezOrzeczen(rejestr) ? { zdanie: ZDANIE_BRAK_ORZECZEN, przypisy: [] } : PUSTA;

  // Rozbieznosc orzecznictwa: gdy zdanie ja nazywa, stanowisko musi byc `rozbiezne`,
  // a schemat wymusi wtedy co najmniej dwa stanowiska — usrednienie jest strukturalnie
  // niemozliwe.
  const rozbiezne = doOrzecznictwa
    ? /\b(rozbieżn|rozbież|odmienn|sporne|dwa stanowiska|nie jest jednolit)\w*/i.test(doOrzecznictwa.tekst)
    : false;

  // Stanowiska rozbieżne to zdania z kotwicą do różnych orzeczeń. Bez nich każde omówienie nazywające
  // rozbieżność (czego wymaga instrukcja engine) przegrywało kontrolę „usrednienie_rozbieznosci”.
  const stanowiska: Array<{ opis: string; przypisy: Przypis[] }> = [];
  if (rozbiezne) {
    const uzyte = new Set<string>();
    for (const z of zdaniaZP) {
      const orz = z.przypisy.filter((p) => rejestr.get(p.trafienie)?.repozytorium === "orzecznictwo");
      if (!orz.length || orz.some((p) => uzyte.has(p.trafienie))) continue;
      orz.forEach((p) => uzyte.add(p.trafienie));
      stanowiska.push({ opis: dopelnijKropke(z.tekst), przypisy: orz });
    }
  }

  const analiza: Analiza = {
    ustalenie: sek(ustalenie),
    podstawa: sek(podstawa),
    warunek: sek(doWarunku),
    orzecznictwo: {
      ...sekcjaOrzecznictwa,
      stanowisko: doOrzecznictwa ? (rozbiezne ? "rozbiezne" : "dominujace") : "brak",
      ...(rozbiezne ? { stanowiska } : {}),
    },
    luka: {
      obecna: opcje.brakiRepozytoriow.length > 0 || opcje.budzetNiepelny,
      zdanie:
        opcje.brakiRepozytoriow.length > 0
          ? `W bazie nie znaleziono materiału w repozytoriach: ${opcje.brakiRepozytoriow.join(", ")} — omówienie stoi wyłącznie na pozostałych.`
          : opcje.budzetNiepelny
            ? "Do omówienia nie weszła całość znalezionego materiału — budżet sesji objął tylko część dokumentów."
            : "brak",
      przypisy: [],
    },
    kierunek: {
      obecna: !!opcje.kierunek,
      zdanie: opcje.kierunek ? dopelnijKropke(opcje.kierunek) : "brak",
      przypisy: [],
    },
  };

  return { analiza, rejestr_przypisow: rejestrPrzypisow };
}

function dopelnijKropke(t: string): string {
  const s = t.trim().replace(/\n+/g, " ");
  return /[.?!]$/.test(s) ? s : `${s}.`;
}

/** Pelna kontrola U2 nad zlozonym omowieniem. */
export function sprawdzAnalize(a: Analiza, rejestr: Map<string, PozycjaRejestru>, budzetNiepelny: boolean): WynikWalidacji {
  const n: Array<{ kod: Naruszenie; szczegol: string }> = [];

  // Sekcje 1-4 sa obowiazkowe i kazda musi miec co najmniej jeden przypis.
  for (const [nazwa, s] of [
    ["ustalenie", a.ustalenie],
    ["podstawa", a.podstawa],
    ["warunek", a.warunek],
    ["orzecznictwo", a.orzecznictwo],
  ] as Array<[string, SekcjaZPrzypisem]>) {
    if (!s.zdanie) {
      n.push({ kod: "brak_przypisu", szczegol: `sekcja ${nazwa} pusta` });
      continue;
    }
    const brakOrzeczen = nazwa === "orzecznictwo" && a.orzecznictwo.stanowisko === "brak" && bezOrzeczen(rejestr);
    n.push(...sprawdzZdanie(s.zdanie, s.przypisy, rejestr, !brakOrzeczen));
  }

  // Sekcja `luka` mowi o tym, czego nie ma — przypisow miec nie moze.
  if (a.luka.obecna && (a.luka.przypisy?.length ?? 0) > 0) {
    n.push({ kod: "przypis_spoza_rejestru", szczegol: "sekcja luka nie moze miec przypisow" });
  }

  if (a.orzecznictwo.stanowisko === "rozbiezne" && (a.orzecznictwo.stanowiska?.length ?? 0) < 2) {
    n.push({ kod: "usrednienie_rozbieznosci", szczegol: "stanowisko rozbiezne bez dwoch stanowisk" });
  }

  if (budzetNiepelny && !a.luka.obecna) {
    n.push({ kod: "budzet_nieoznaczony", szczegol: "material niepelny bez oznaczenia w sekcji luka" });
  }

  return { przeszla: n.length === 0, naruszenia: n };
}
