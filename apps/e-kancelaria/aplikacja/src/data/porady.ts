// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Jedno zrodlo prawdy dla listy artykulow poradnikowych.
 *
 * Importuja to `app/sitemap.ts`, `app/porady/page.tsx` oraz komponenty
 * wiazace klaster poradnikowy z klastrem miejskim.
 *
 * Rozjazd bral sie stad, ze lista w sitemap.ts (12 pozycji) i tablica
 * `articles` w porady/page.tsx (15 pozycji) byly niezalezne. Trzy artykuly
 * istnialy, byly linkowane z hubu, ale nie trafialy do mapy witryny.
 */

import { topics } from "@/data/topics";

export type PoradaWpis = {
  slug: string;
  tytul: string;
  priority: number;
  /** Kategoria stron miejskich, do ktorej artykul nalezy tematycznie. */
  kategoria?: string;
};

export const PORADY: PoradaWpis[] = [
  { slug: "sprzeciw-od-nakazu-zaplaty",            tytul: "Sprzeciw od nakazu zapłaty — jak napisać i w jakim terminie",                  priority: 0.9,  kategoria: "nakaz-zaplaty" },
  { slug: "windykacja-jak-sie-bronic",             tytul: "Windykacja — wezwanie do zapłaty i zarzut przedawnienia",                  priority: 0.85, kategoria: "windykacja" },
  { slug: "wypowiedzenie-umowy-o-prace",           tytul: "Odwołanie od wypowiedzenia umowy o pracę — prawa pracownika",          priority: 0.85, kategoria: "prawo-pracy" },
  { slug: "analiza-umowy-online",                  tytul: "Analiza umowy przed podpisaniem — klauzule do weryfikacji",              priority: 0.85, kategoria: "pisma-procesowe" },
  { slug: "reklamacja-konsumenta",                 tytul: "Reklamacja towaru i zwrot — jak złożyć reklamację",               priority: 0.85 },
  { slug: "odszkodowanie-za-wypadek",              tytul: "Odszkodowanie za wypadek — wysokość i dochodzenie",           priority: 0.85 },
  { slug: "rozwod-krok-po-kroku",                  tytul: "Pozew o rozwód — procedura krok po kroku",                priority: 0.9,  kategoria: "rozwod" },
  { slug: "alimenty-jak-uzyskac",                  tytul: "Pozew o alimenty — jak uzyskać i egzekwować",                    priority: 0.9,  kategoria: "alimenty" },
  { slug: "wezwanie-do-zaplaty-parking-market",    tytul: "Wezwanie do zapłaty za parking pod marketem — czy trzeba płacić?",   priority: 0.9,  kategoria: "windykacja" },
  { slug: "mandat-za-przekroczenie-predkosci",     tytul: "Mandat za przekroczenie prędkości — przyjąć czy odmówić?",     priority: 0.9 },
  { slug: "kontrola-drogowa-prawa-kierowcy",       tytul: "Kontrola drogowa — prawa i obowiązki kierowcy",            priority: 0.85 },
  { slug: "spadek-krok-po-kroku",                  tytul: "Spadek krok po kroku — przyjęcie, odrzucenie, terminy",   priority: 0.9,  kategoria: "spadki" },
  { slug: "sprawa-spadkowa-polsko-niemiecka-2026", tytul: "Polsko-niemiecka sprawa spadkowa 2026",                   priority: 0.9,  kategoria: "spadki" },
  { slug: "e-sad-elektroniczny-nakaz-zaplaty",     tytul: "Elektroniczny nakaz zapłaty z e-Sądu (EPU) — sprzeciw",           priority: 0.9,  kategoria: "nakaz-zaplaty" },
  { slug: "egzekucja-komornicza-w-pigulce",        tytul: "Egzekucja komornicza — zajęcie konta, skarga na komornika",                          priority: 0.85, kategoria: "windykacja" },
  { slug: "upadlosc-konsumencka",                  tytul: "Upadłość konsumencka — przesłanki i przebieg",                    priority: 0.85 },
];

export const SLUGI_PORAD = PORADY.map((p) => p.slug);

/**
 * Kategoria stron miejskich -> artykuly poradnikowe.
 * Kolejnosc ma znaczenie: pierwsze dwa-trzy trafiaja na strone miejska.
 */
export const PORADY_DLA_KATEGORII: Record<string, PoradaWpis[]> = topics.reduce(
  (acc, t) => {
    acc[t.slug] = PORADY.filter((p) => p.kategoria === t.slug);
    return acc;
  },
  {} as Record<string, PoradaWpis[]>,
);

// Rozwod i alimenty prowadza do siebie nawzajem — to jedna sprawa rodzinna.
PORADY_DLA_KATEGORII["rozwod"] = [
  ...PORADY_DLA_KATEGORII["rozwod"],
  ...PORADY.filter((p) => p.slug === "alimenty-jak-uzyskac"),
];
PORADY_DLA_KATEGORII["alimenty"] = [
  ...PORADY_DLA_KATEGORII["alimenty"],
  ...PORADY.filter((p) => p.slug === "rozwod-krok-po-kroku"),
];
PORADY_DLA_KATEGORII["pisma-procesowe"] = [
  ...PORADY.filter((p) => p.slug === "sprzeciw-od-nakazu-zaplaty"),
  ...PORADY_DLA_KATEGORII["pisma-procesowe"],
];

/**
 * Kontrola w czasie budowy. Brak takiej kontroli byl przyczyna tego,
 * ze drugi wyrozniony artykul nie renderowal sie nigdzie przez pol roku.
 */
const znaneKategorie = new Set(topics.map((t) => t.slug));
for (const p of PORADY) {
  if (p.kategoria && !znaneKategorie.has(p.kategoria)) {
    throw new Error(
      `data/porady.ts: artykul "${p.slug}" wskazuje kategorie "${p.kategoria}", ktorej nie ma w topics.ts`,
    );
  }
}
