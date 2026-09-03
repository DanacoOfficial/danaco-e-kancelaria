
// Data stanu = dzien zbudowania wydania. Wczesniej byla stala wpisana
// recznie i zostawala w tyle za trescia, wiec mapa witryny zglaszala
// Google, ze nic sie nie zmienilo, mimo zmian na stronach.
const DATA_STANU = "2026-09-03T00:00:00.000Z";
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
 * GSC po przesłaniu automatycznie "odkryje" wszystkie 4 segmenty
 * i zaindeksuje cały kontent (165 URL).
 *
 * Pozostałe sitemap'y (segmenty) wciąż są dostępne pod:
 *   /sitemap/0.xml — 26 statycznych stron
 *   /sitemap/1.xml — 13 porad (artykułów)
 *   /sitemap/2.xml — 21 miast + precedensów
 *   /sitemap/3.xml — 105 usługi (city × topic)
 */

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";

export const dynamic = "force-static";
export const revalidate = 3600; // 1h cache

export async function GET() {
  const now = DATA_STANU;
  const segments = [0, 1, 2, 3, 4];

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...segments.map(
      (id) =>
        `  <sitemap><loc>${BASE}/sitemap/${id}.xml</loc><lastmod>${now}</lastmod></sitemap>`,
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
