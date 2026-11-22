// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Adresy, które mają trafić do indeksu Google najpierw: osobna mapa witryny (segment 6), blok linków na stronie
// głównej i kolejka ręcznych próśb o zindeksowanie (tools/e-kancelaria/skrypty/kolejka-indeksacji.py). Stan z audytu GSC 07.10.2026.

export const PRIORYTET_PORADY = [
  "analiza-umowy-online",
  "odszkodowanie-za-wypadek",
  "reklamacja-konsumenta",
  "upadlosc-konsumencka",
  "sprawa-spadkowa-polsko-niemiecka-2026",
];

export const PRIORYTET_PRECEDENSY = [
  "klauzule-abuzywne-umowy-kredytowe-linia-tsue-sn",
  "rozwod-bez-orzekania-o-winie-linia-orzecznicza",
  "iii-czp-45-19-prowizja-wczesniejsza-splata-kredytu",
  "reczkowicz-polska-etpc-neo-krs",
];

export const PRIORYTET_MIASTA_TEMATY = [
  "/alimenty/torun",
  "/prawo-pracy/bialystok",
  "/prawo-pracy/warszawa",
  "/spadki/poznan",
];

export const PRIORYTET_KODEKSY = [
  "kodeks-postepowania-cywilnego",
  "kodeks-cywilny",
  "kodeks-rodzinny-i-opiekunczy",
  "kodeks-pracy",
  "kodeks-karny",
  "kodeks-postepowania-administracyjnego",
];

// Artykuły ustaw powiązane z usługami (nakaz zapłaty, przedawnienie, alimenty, praca), w kolejności próśb.
export const PRIORYTET_ARTYKULY = [
  "/przepisy/kodeks-postepowania-cywilnego/art-480-2",
  "/przepisy/kodeks-postepowania-cywilnego/art-499",
  "/przepisy/kodeks-postepowania-cywilnego/art-505",
  "/przepisy/kodeks-cywilny/art-118",
  "/przepisy/kodeks-rodzinny-i-opiekunczy/art-133",
  "/przepisy/kodeks-rodzinny-i-opiekunczy/art-135",
  "/przepisy/kodeks-rodzinny-i-opiekunczy/art-138",
  "/przepisy/kodeks-pracy/art-30",
  "/przepisy/kodeks-pracy/art-45",
  "/przepisy/kodeks-pracy/art-52",
  "/przepisy/kodeks-cywilny/art-415",
  "/przepisy/kodeks-cywilny/art-471",
  "/przepisy/kodeks-cywilny/art-385",
  "/przepisy/kodeks-postepowania-cywilnego/art-126",
  "/przepisy/kodeks-postepowania-cywilnego/art-232",
  "/przepisy/kodeks-postepowania-cywilnego/art-758",
  "/przepisy/kodeks-postepowania-cywilnego/art-777",
  "/przepisy/kodeks-cywilny/art-123",
  "/przepisy/kodeks-cywilny/art-509",
  "/przepisy/kodeks-cywilny/art-991",
  "/przepisy/kodeks-cywilny/art-922",
  "/przepisy/kodeks-pracy/art-36",
  "/przepisy/kodeks-rodzinny-i-opiekunczy/art-27",
  "/przepisy/kodeks-karny/art-148",
];

const HUBY = ["/uslugi", "/porady", "/precedensy", "/miasta", "/przepisy", "/instytucje"];

/** Kolejność = kolejność próśb o zindeksowanie: strony poza strefą przepisów, huby, kodeksy, artykuły. */
export const PRIORYTET_INDEKSACJI: string[] = [
  "/konsultacja",
  "/zgloszenie",
  ...PRIORYTET_PORADY.map((s) => `/porady/${s}`),
  ...PRIORYTET_PRECEDENSY.map((s) => `/precedensy/${s}`),
  ...PRIORYTET_MIASTA_TEMATY,
  ...HUBY,
  ...PRIORYTET_KODEKSY.map((s) => `/przepisy/${s}`),
  ...PRIORYTET_ARTYKULY,
];
