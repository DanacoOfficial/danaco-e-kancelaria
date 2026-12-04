// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { SEGMENTY_MAPY, segmentMapy } from "@/lib/mapa-witryny";
import { najpozniej } from "@/lib/daty-zmian";

/**
 * Sitemap INDEX (alternatywny endpoint /sitemap-index.xml).
 *
 * W Next.js 16 z generateSitemaps natywny /sitemap.xml index NIE jest
 * generowany — Next.js produkuje tylko segmenty /sitemap/[id].xml.
 *
 * Ten endpoint dostarcza klasyczny sitemap index, który można przesłać
 * w GSC (Mapy witryn → Dodaj nową mapę):
 *
 *   https://e-kancelaria.app/sitemap-index.xml
 *
 * GSC po przesłaniu automatycznie "odkryje" wszystkie segmenty.
 *
 * Pozostałe sitemap'y (segmenty) wciąż są dostępne pod:
 *   /sitemap/0.xml — strony statyczne
 *   /sitemap/1.xml — porady
 *   /sitemap/2.xml — miasta i precedensy
 *   /sitemap/3.xml — usługi (miasto × temat)
 *   /sitemap/4.xml — przepisy (hub i kodeksy)
 *   /sitemap/5.xml — przepisy (artykuły)
 *   /sitemap/6.xml — strony sprzedażowe i usługowe
 *   /sitemap/7.xml — strony jednostek z repozytorium instytucji
 */

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";

export const dynamic = "force-static";
export const revalidate = 3600; // 1h cache (lastmod segmentu jednostek z repozytorium)

export async function GET() {
  const segments = SEGMENTY_MAPY;
  // lastmod segmentu = najnowsza zmiana adresu w nim (nie jedna stała dla wszystkich).
  const daty = await Promise.all(
    segments.map(async (id) =>
      najpozniej(...(await segmentMapy(id)).map((u) => (u.lastModified ? new Date(u.lastModified).toISOString() : null))),
    ),
  );

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...segments.map(
      (id, i) =>
        `  <sitemap><loc>${BASE}/sitemap/${id}.xml</loc><lastmod>${daty[i]}</lastmod></sitemap>`,
    ),
    "</sitemapindex>",
    "",
  ].join("\n");

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
