// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { MetadataRoute } from "next";
import { SEGMENTY_MAPY, segmentMapy } from "@/lib/mapa-witryny";

/**
 * Segmented sitemap (Next.js 16 generateSitemaps).
 *
 * Per SEO audit recommendation (2026-05-17 pkt 4.2): podział na segmenty
 * ułatwia diagnozę w Google Search Console. Liczba segmentów = SEGMENTY_MAPY
 * (src/lib/mapa-witryny.ts):
 *
 *  /sitemap-index.xml    → indeks map (adres w robots.txt; /sitemap.xml przekierowuje 301)
 *  /sitemap/0.xml        → strony statyczne (home, cennik, dokumenty prawne, dla-firm itd.)
 *  /sitemap/1.xml        → porady
 *  /sitemap/2.xml        → miasta + precedensy
 *  /sitemap/3.xml        → usługi (macierz miasto × temat — główna powierzchnia SEO)
 *  /sitemap/4..6.xml     → przepisy, artykuły, strony sprzedażowe i usługowe (bez dublowania)
 *  /sitemap/7.xml        → strony jednostek /instytucje/jednostka/<id> (po 5 000 adresów na segment)
 *
 * GSC will detect each sub-sitemap independently — coverage report shows
 * which segment has indexing issues.
 *
 * Exclusions (stan faktyczny, sprawdzony 02.09.2026):
 * - `/zgloszenie` — indexable landing (title, description, canonical), listed since 04.09.2026
 * - `/wynik/[id]` — private user results, blocked by robots.txt + `noindex`
 * - `/api/*` — API handlers, blocked by robots.txt
 * - `/mapa-strony` — `noindex`, sama lista odsylaczy bez wlasnej tresci
 * - `/zaloguj` — `noindex`, publiczny formularz logowania
 * - `/repozytorium/**` — repozytorium bazy dla zalogowanych, `noindex`;
 *   czyta bazę na żywo (37 944 akty), więc lista adresów byłaby otwarta,
 *   a kontrolą indeksacji pozostaje jawna lista w `src/data/przepisy.ts`
 * - `/przepisy/<akt spoza AKTY_PRZEPISOW>` — strony aktów, do których prowadzi
 *   karta wyniku wyszukiwarki (KPK, KW, KSH, ORD, UKSC); zwracają 200, ale mają
 *   `noindex` i nie ma ich w segmencie 4 — segment buduje się wyłącznie
 *   z AKTY_PRZEPISOW, więc rozjazd sitemapy z indeksem jest niemożliwy
 */

// Segment jednostek czyta repozytorium instytucji: odświeżanie co godzinę zamiast stałej treści z czasu budowy.
export const revalidate = 3600;

export async function generateSitemaps() {
  // 0 statyczne, 1 porady, 2 miasta + precedensy, 3 miasto × temat, 4 kodeksy, 5 artykuły, 6 sprzedażowe i usługowe, 7 jednostki
  return SEGMENTY_MAPY.map((id) => ({ id }));
}

export default async function sitemap({ id }: { id: Promise<number> | number }): Promise<MetadataRoute.Sitemap> {
  return segmentMapy(id);
}
