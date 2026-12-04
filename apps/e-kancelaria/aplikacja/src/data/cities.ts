// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Polish cities — Tier 1 Faza A (5 cities).
 *
 * SEO strategy: each city gets its own set of topic pages under /[topic]/[miasto].
 * To avoid "doorway page" penalties, every city page must render genuinely unique
 * local content — which requires genuinely unique local DATA. This file is the
 * single source of truth for that data.
 *
 * Data sources (all public):
 * - Courts: Ministerstwo Sprawiedliwości — rejestr sądów powszechnych
 * - Population: GUS BDL (dane z 31.12.2024, urząd statystyczny)
 * - Postal codes: Poczta Polska / GUS TERYT
 * - Coordinates: OpenStreetMap / Wikipedia
 *
 * Faza A expands to 50 cities. After Tier 1 validates in GSC, Faza B adds
 * all remaining county seats from topics.ts × cities.ts combinations.
 */

export interface CityCourt {
  /** Full official name, e.g. "Sąd Okręgowy w Warszawie" */
  name: string;
  /** Street address */
  address: string;
  /** Postal code */
  postalCode: string;
  /** Main phone, if published */
  phone?: string;
  /** URL to the court's official page, if published */
  website?: string;
}

export interface City {
  /** URL-safe slug in ASCII (no Polish diacritics) */
  slug: string;
  /** Display name in Polish, WITH diacritics */
  name: string;
  /** Locative case — "w Warszawie", "w Krakowie" — used in headings and copy */
  nameLocative: string;
  /**
   * Dopelniacz — "Warszawy", "Krakowa". Bez przyimka.
   *
   * Potrzebny, bo `nameLocative` NIESIE JUZ przyimek ("w Warszawie"), przez co
   * szablony pisane jako "w {{city}}" dawaly "w w Warszawie", a konstrukcje
   * z "dla" siegaly po mianownik ("sad okregowy dla Warszawa").
   */
  nameGenitive: string;
  /** Voivodeship display name */
  voivodeship: string;
  /** Population as of the latest GUS snapshot. Used for "X mieszkańców" copy. */
  population: number;
  /** Postal code zone — used in local snippets */
  postalCodeZone: string;
  /** District court (for most day-to-day matters) */
  sadRejonowy: CityCourt;
  /** Circuit court (for divorce, bigger civil cases) */
  sadOkregowy: CityCourt;
  /** Geo coordinates for `NearbyCitiesNav` distance calculation */
  latitude: number;
  longitude: number;
}

export const cities: City[] = [
  {
    slug: "warszawa",
    name: "Warszawa",
    nameLocative: "w Warszawie",
    nameGenitive: "Warszawy",
    voivodeship: "mazowieckie",
    population: 1_860_281,
    postalCodeZone: "00-001 – 04-999",
    sadRejonowy: {
      name: "Sąd Rejonowy dla Warszawy-Śródmieścia",
      address: "ul. Marszałkowska 82",
      postalCode: "00-517 Warszawa",
      phone: "22 55 39 000",
      website: "https://warszawa-srodmiescie.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Warszawie",
      address: "al. Solidarności 127",
      postalCode: "00-898 Warszawa",
      phone: "22 440 80 00",
      website: "https://warszawa.so.gov.pl",
    },
    latitude: 52.2297,
    longitude: 21.0122,
  },
  {
    slug: "krakow",
    name: "Kraków",
    nameLocative: "w Krakowie",
    nameGenitive: "Krakowa",
    voivodeship: "małopolskie",
    population: 803_282,
    postalCodeZone: "30-001 – 31-999",
    sadRejonowy: {
      name: "Sąd Rejonowy dla Krakowa-Śródmieścia",
      address: "ul. Przy Rondzie 7",
      postalCode: "31-547 Kraków",
      phone: "12 619 50 00",
      website: "https://www.gov.pl/web/sprawiedliwosc/znajdz-wybrany-sad-powszechny",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Krakowie",
      address: "ul. Przy Rondzie 7",
      postalCode: "31-547 Kraków",
      phone: "12 619 50 00",
      website: "https://krakow.so.gov.pl",
    },
    latitude: 50.0647,
    longitude: 19.9450,
  },
  {
    slug: "wroclaw",
    name: "Wrocław",
    nameLocative: "we Wrocławiu",
    nameGenitive: "Wrocławia",
    voivodeship: "dolnośląskie",
    population: 674_079,
    postalCodeZone: "50-001 – 54-999",
    sadRejonowy: {
      name: "Sąd Rejonowy dla Wrocławia-Śródmieścia",
      address: "ul. Podwale 30",
      postalCode: "50-040 Wrocław",
      phone: "71 748 96 00",
      website: "https://wroclaw-srodmiescie.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy we Wrocławiu",
      address: "ul. Sądowa 1",
      postalCode: "50-046 Wrocław",
      phone: "71 370 43 00",
      website: "https://wroclaw.so.gov.pl",
    },
    latitude: 51.1079,
    longitude: 17.0385,
  },
  {
    slug: "poznan",
    name: "Poznań",
    nameLocative: "w Poznaniu",
    nameGenitive: "Poznania",
    voivodeship: "wielkopolskie",
    population: 540_325,
    postalCodeZone: "60-001 – 61-999",
    sadRejonowy: {
      name: "Sąd Rejonowy Poznań — Stare Miasto",
      address: "ul. Młyńska 1a",
      postalCode: "61-729 Poznań",
      phone: "61 647 34 44",
      website: "https://poznan-staremiasto.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Poznaniu",
      address: "ul. Hejmowskiego 2",
      postalCode: "61-736 Poznań",
      phone: "61 628 30 00",
      website: "https://poznan.so.gov.pl",
    },
    latitude: 52.4064,
    longitude: 16.9252,
  },
  {
    slug: "gdansk",
    name: "Gdańsk",
    nameLocative: "w Gdańsku",
    nameGenitive: "Gdańska",
    voivodeship: "pomorskie",
    population: 486_345,
    postalCodeZone: "80-001 – 80-999",
    sadRejonowy: {
      name: "Sąd Rejonowy Gdańsk-Południe",
      address: "ul. 3 Maja 9a",
      postalCode: "80-802 Gdańsk",
      phone: "58 324 25 50",
      website: "https://gdansk-poludnie.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Gdańsku",
      address: "ul. Nowe Ogrody 30/34",
      postalCode: "80-803 Gdańsk",
      phone: "58 321 30 00",
      website: "https://gdansk.so.gov.pl",
    },
    latitude: 54.3520,
    longitude: 18.6466,
  },
  {
    slug: "lodz",
    name: "Łódź",
    nameLocative: "w Łodzi",
    nameGenitive: "Łodzi",
    voivodeship: "łódzkie",
    population: 664_071,
    postalCodeZone: "90-001 – 94-999",
    sadRejonowy: {
      name: "Sąd Rejonowy dla Łodzi-Śródmieścia",
      address: "al. Kościuszki 107/109",
      postalCode: "90-928 Łódź",
      phone: "42 664 54 00",
      website: "https://lodz-srodmiescie.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Łodzi",
      address: "pl. Dąbrowskiego 5",
      postalCode: "90-921 Łódź",
      phone: "42 677 89 00",
      website: "https://lodz.so.gov.pl",
    },
    latitude: 51.7592,
    longitude: 19.4560,
  },
  {
    slug: "katowice",
    name: "Katowice",
    nameLocative: "w Katowicach",
    nameGenitive: "Katowic",
    voivodeship: "śląskie",
    population: 285_711,
    postalCodeZone: "40-001 – 40-999",
    sadRejonowy: {
      name: "Sąd Rejonowy Katowice-Wschód",
      address: "ul. Lompy 14",
      postalCode: "40-040 Katowice",
      phone: "32 604 70 00",
      website: "https://katowice-wschod.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Katowicach",
      address: "ul. Francuska 38",
      postalCode: "40-028 Katowice",
      phone: "32 607 00 00",
      website: "https://katowice.so.gov.pl",
    },
    latitude: 50.2649,
    longitude: 19.0238,
  },
  {
    slug: "szczecin",
    name: "Szczecin",
    nameLocative: "w Szczecinie",
    nameGenitive: "Szczecina",
    voivodeship: "zachodniopomorskie",
    population: 389_621,
    postalCodeZone: "70-001 – 71-999",
    sadRejonowy: {
      name: "Sąd Rejonowy Szczecin-Centrum",
      address: "ul. Kaszubska 42",
      postalCode: "70-227 Szczecin",
      phone: "91 48 55 400",
      website: "https://szczecin-centrum.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Szczecinie",
      address: "ul. Kaszubska 42",
      postalCode: "70-952 Szczecin",
      phone: "91 48 55 000",
      website: "https://szczecin.so.gov.pl",
    },
    latitude: 53.4289,
    longitude: 14.5530,
  },
  {
    slug: "lublin",
    name: "Lublin",
    nameLocative: "w Lublinie",
    nameGenitive: "Lublina",
    voivodeship: "lubelskie",
    population: 331_243,
    postalCodeZone: "20-001 – 20-999",
    sadRejonowy: {
      name: "Sąd Rejonowy Lublin-Zachód",
      address: "ul. Krakowskie Przedmieście 76",
      postalCode: "20-950 Lublin",
      phone: "81 478 11 00",
      website: "https://lublin-zachod.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Lublinie",
      address: "ul. Krakowskie Przedmieście 43",
      postalCode: "20-076 Lublin",
      phone: "81 46 40 100",
      website: "https://lublin.so.gov.pl",
    },
    latitude: 51.2465,
    longitude: 22.5684,
  },
  {
    slug: "bydgoszcz",
    name: "Bydgoszcz",
    nameLocative: "w Bydgoszczy",
    nameGenitive: "Bydgoszczy",
    voivodeship: "kujawsko-pomorskie",
    population: 339_053,
    postalCodeZone: "85-001 – 85-999",
    sadRejonowy: {
      name: "Sąd Rejonowy w Bydgoszczy",
      address: "ul. Wały Jagiellońskie 4",
      postalCode: "85-131 Bydgoszcz",
      phone: "52 325 33 00",
      website: "https://bydgoszcz.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Bydgoszczy",
      address: "ul. Wały Jagiellońskie 2",
      postalCode: "85-128 Bydgoszcz",
      phone: "52 325 30 00",
      website: "https://bydgoszcz.so.gov.pl",
    },
    latitude: 53.1235,
    longitude: 18.0084,
  },
  {
    slug: "bialystok",
    name: "Białystok",
    nameLocative: "w Białymstoku",
    nameGenitive: "Białegostoku",
    voivodeship: "podlaskie",
    population: 293_521,
    postalCodeZone: "15-001 – 16-999",
    sadRejonowy: {
      name: "Sąd Rejonowy w Białymstoku",
      address: "ul. Mickiewicza 103",
      postalCode: "15-950 Białystok",
      phone: "85 665 64 00",
      website: "https://bialystok.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Białymstoku",
      address: "ul. Marii Skłodowskiej-Curie 1",
      postalCode: "15-950 Białystok",
      phone: "85 745 92 00",
      website: "https://bialystok.so.gov.pl",
    },
    latitude: 53.1325,
    longitude: 23.1688,
  },
  {
    slug: "czestochowa",
    name: "Częstochowa",
    nameLocative: "w Częstochowie",
    nameGenitive: "Częstochowy",
    voivodeship: "śląskie",
    population: 214_342,
    postalCodeZone: "42-200 – 42-299",
    sadRejonowy: {
      name: "Sąd Rejonowy w Częstochowie",
      address: "ul. Dąbrowskiego 23/35",
      postalCode: "42-200 Częstochowa",
      phone: "34 368 41 00",
      website: "https://czestochowa.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Częstochowie",
      address: "ul. Dąbrowskiego 23/35",
      postalCode: "42-200 Częstochowa",
      phone: "34 368 42 00",
      website: "https://czestochowa.so.gov.pl",
    },
    latitude: 50.7964,
    longitude: 19.1201,
  },
  {
    slug: "torun",
    name: "Toruń",
    nameLocative: "w Toruniu",
    nameGenitive: "Torunia",
    voivodeship: "kujawsko-pomorskie",
    population: 196_935,
    postalCodeZone: "87-100 – 87-199",
    sadRejonowy: {
      name: "Sąd Rejonowy w Toruniu",
      address: "ul. Władysława Warneńczyka 1",
      postalCode: "87-100 Toruń",
      phone: "56 677 60 00",
      website: "https://torun.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Toruniu",
      address: "ul. Piekary 51",
      postalCode: "87-100 Toruń",
      phone: "56 610 56 00",
      website: "https://torun.so.gov.pl",
    },
    latitude: 53.0138,
    longitude: 18.5984,
  },
  {
    slug: "gdynia",
    name: "Gdynia",
    nameLocative: "w Gdyni",
    nameGenitive: "Gdyni",
    voivodeship: "pomorskie",
    population: 243_918,
    postalCodeZone: "81-001 – 81-999",
    sadRejonowy: {
      name: "Sąd Rejonowy w Gdyni",
      address: "pl. Konstytucji 5",
      postalCode: "81-354 Gdynia",
      phone: "58 660 00 00",
      website: "https://gdynia.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Gdańsku",
      address: "ul. Nowe Ogrody 30/34",
      postalCode: "80-803 Gdańsk",
      phone: "58 321 30 00",
      website: "https://gdansk.so.gov.pl",
    },
    latitude: 54.5189,
    longitude: 18.5305,
  },
  {
    slug: "radom",
    name: "Radom",
    nameLocative: "w Radomiu",
    nameGenitive: "Radomia",
    voivodeship: "mazowieckie",
    population: 198_194,
    postalCodeZone: "26-600 – 26-699",
    sadRejonowy: {
      name: "Sąd Rejonowy w Radomiu",
      address: "ul. Warszawska 1",
      postalCode: "26-610 Radom",
      phone: "48 368 04 42",
      website: "https://radom.sr.gov.pl",
    },
    sadOkregowy: {
      name: "Sąd Okręgowy w Radomiu",
      address: "ul. Marszałka Józefa Piłsudskiego 10",
      postalCode: "26-600 Radom",
      phone: "48 363 04 00",
      website: "https://radom.so.gov.pl",
    },
    latitude: 51.4027,
    longitude: 21.1471,
  },
];

export const citiesBySlug: Record<string, City> = Object.fromEntries(
  cities.map((c) => [c.slug, c]),
);

/** Haversine distance in km between two cities — used by NearbyCitiesNav. */
export function distanceKm(a: City, b: City): number {
  const R = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.asin(Math.sqrt(x));
}

/** Returns N nearest cities to the given one, excluding itself. */
export function nearestCities(origin: City, count = 4): City[] {
  return cities
    .filter((c) => c.slug !== origin.slug)
    .map((c) => ({ city: c, dist: distanceKm(origin, c) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, count)
    .map((x) => x.city);
}
