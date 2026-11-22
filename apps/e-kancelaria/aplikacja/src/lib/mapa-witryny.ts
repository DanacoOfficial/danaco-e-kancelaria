// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { MetadataRoute } from "next";
import { cities } from "@/data/cities";
import { AKTY_PRZEPISOW, adresArtykulu } from "@/data/przepisy";
import { topics } from "@/data/topics";
import { precedensy } from "@/data/precedensy";
import { LEGAL_URLS } from "@/data/legal/url-mapping";
import { PORADY } from "@/data/porady";
import { dataStrony, dataPrzepisow, dataMiastaTematu, dataMiasta } from "@/lib/daty-zmian";
import { STRONY_POMOCY } from "@/data/landing-pomoc";
import { WZORY } from "@/data/tresci";
import { SEGMENTY_JEDNOSTEK, idJednostek, dataDanychJednostek, jednostkiSegmentu } from "@/lib/mapa-jednostek";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";

// Segmenty map witryny — wspólne dla /sitemap/[id].xml i /sitemap-index.xml.
// 4: hub przepisów i kodeksy, 5: artykuły, 6: strony sprzedażowe i usługowe (każdy adres tylko w jednym segmencie),
// 7+: strony jednostek /instytucje/jednostka/<id> (po 5 000 adresów).
export const SEGMENTY_MAPY = [0, 1, 2, 3, 4, 5, 6, ...SEGMENTY_JEDNOSTEK];

/** Strony sprzedażowe i usługowe (segment 6); lista kontrolna GSC zawiera te same adresy. */
export const STRONY_SPRZEDAZOWE: { sciezka: string; priority: number; changeFrequency: "weekly" | "monthly" }[] = [
  { sciezka: "/", priority: 1.0, changeFrequency: "weekly" },
  { sciezka: "/cennik", priority: 0.9, changeFrequency: "weekly" },
  { sciezka: "/zgloszenie", priority: 0.9, changeFrequency: "monthly" },
  { sciezka: "/jak-to-dziala", priority: 0.9, changeFrequency: "monthly" },
  { sciezka: "/uslugi", priority: 0.9, changeFrequency: "weekly" },
  { sciezka: "/przyklad-analizy", priority: 0.9, changeFrequency: "monthly" },
  { sciezka: "/konsultacja", priority: 0.7, changeFrequency: "monthly" },
];

/** Data zmiany treści adresu z mapy priorytetowej: te same źródła co w mapach swoich grup. */
export function dataAdresuPriorytetowego(sciezka: string): string {
  const poSegmentach = sciezka.split("/").filter(Boolean);
  const [pierwszy, drugi] = poSegmentach;
  if (pierwszy === "przepisy" && drugi) return dataPrzepisow(drugi);
  if (pierwszy === "porady" && drugi) return dataStrony(sciezka);
  if (pierwszy === "precedensy" && drugi) return dataStrony("/precedensy/[slug]");
  if (pierwszy === "pomoc" && drugi) return dataStrony("/pomoc/[temat]");
  if (pierwszy === "wzory" && drugi) return dataStrony("/wzory/[pismo]");
  if (pierwszy === "miasta" && drugi) return dataMiasta();
  if (poSegmentach.length === 2 && topics.some((t) => t.slug === pierwszy)) return dataMiastaTematu(pierwszy);
  return dataStrony(sciezka);
}

export async function segmentMapy(id: Promise<number> | number): Promise<MetadataRoute.Sitemap> {
  // Next.js 16: id is a Promise — must await
  const resolvedId = await Promise.resolve(id);
  const segmentId = Number(resolvedId);

  // ── 0: Static pages (home, cennik, legal, business, miasta hub, etc.) ──
  if (segmentId === 0) {
    const staticPages: MetadataRoute.Sitemap = [
      { url: `${BASE}/jakie-sprawy`,      lastModified: dataStrony("/jakie-sprawy"), changeFrequency: "monthly", priority: 0.8 },
      { url: `${BASE}/legal-atlas`,       lastModified: dataStrony("/legal-atlas"), changeFrequency: "weekly",  priority: 0.95 },
      { url: `${BASE}/instytucje`,        lastModified: dataStrony("/instytucje"), changeFrequency: "monthly", priority: 0.8 },
      { url: `${BASE}/pro-bono`,          lastModified: dataStrony("/pro-bono"), changeFrequency: "monthly", priority: 0.85 },
      { url: `${BASE}/lexarena`,          lastModified: dataStrony("/lexarena"), changeFrequency: "weekly",  priority: 0.95 },
      { url: `${BASE}/dla-firm`,          lastModified: dataStrony("/dla-firm"), changeFrequency: "monthly", priority: 0.7 },
      { url: `${BASE}/dla-kancelarii`,    lastModified: dataStrony("/dla-kancelarii"), changeFrequency: "monthly", priority: 0.7 },
      { url: `${BASE}/dla-mediow`,        lastModified: dataStrony("/dla-mediow"), changeFrequency: "monthly", priority: 0.65 },
      { url: `${BASE}/o-nas`,             lastModified: dataStrony("/o-nas"), changeFrequency: "monthly", priority: 0.6 },
      { url: `${BASE}/miasta`,            lastModified: dataStrony("/miasta"), changeFrequency: "monthly", priority: 0.85 },
    ];

    // Strony prawne — compliance + E-E-A-T
    const legalPages: MetadataRoute.Sitemap = LEGAL_URLS.map((entry) => ({
      url: `${BASE}/${entry.url}`,
      lastModified: dataStrony(`/${entry.url}`),
      changeFrequency: "yearly" as const,
      priority: entry.priority,
    }));

    return [...staticPages, ...legalPages];
  }

  // ── 1: Porady (advice articles — high SEO value, evergreen) ─────────────
  if (segmentId === 1) {
    const poradaUrls = PORADY;

    return [
      { url: `${BASE}/porady`, lastModified: dataStrony("/porady"), changeFrequency: "weekly" as const, priority: 0.8 },
      ...poradaUrls.map((p) => ({
        url: `${BASE}/porady/${p.slug}`,
        lastModified: dataStrony(`/porady/${p.slug}`),
        changeFrequency: "monthly" as const,
        priority: p.priority,
      })),
    ];
  }

  // ── 2: Miasta hub + Precedensy ──────────────────────────────────────────
  if (segmentId === 2) {
    const cityHubs: MetadataRoute.Sitemap = cities.map((c) => ({
      url: `${BASE}/miasta/${c.slug}`,
      lastModified: dataMiasta(),
      changeFrequency: "monthly",
      priority: 0.75,
    }));

    const precedensyHub: MetadataRoute.Sitemap = [
      { url: `${BASE}/precedensy`, lastModified: dataStrony("/precedensy"), changeFrequency: "weekly", priority: 0.9 },
    ];

    const precedensyPages: MetadataRoute.Sitemap = precedensy.map((p) => ({
      url: `${BASE}/precedensy/${p.slug}`,
      lastModified: dataStrony("/precedensy/[slug]"),
      changeFrequency: "monthly" as const,
      priority: 0.85,
    }));

    return [...cityHubs, ...precedensyHub, ...precedensyPages];
  }

  // ── 3: Uslugi (city × topic matrix — main SEO surface, 96 URLs) ─────────
  if (segmentId === 3) {
    return cities.flatMap((c) =>
      topics.map((t) => ({
        url: `${BASE}/${t.slug}/${c.slug}`,
        lastModified: dataMiastaTematu(t.slug),
        changeFrequency: "monthly" as const,
        priority: 0.7,
      })),
    );
  }

  if (segmentId === 4) {
    const hub = [{ url: `${BASE}/przepisy`, lastModified: dataStrony("/przepisy"), changeFrequency: "weekly" as const, priority: 0.9 }];
    const akty = AKTY_PRZEPISOW.map((a) => ({
      url: `${BASE}/przepisy/${a.slug}`, lastModified: dataPrzepisow(a.slug), changeFrequency: "monthly" as const, priority: 0.7,
    }));
    return [...hub, ...akty];
  }

  if (segmentId === 5) {
    return AKTY_PRZEPISOW.flatMap((a) =>
      a.artykuly.map((n) => ({
        url: `${BASE}${adresArtykulu(a.slug, n)}`, lastModified: dataPrzepisow(a.slug), changeFrequency: "monthly" as const, priority: 0.6,
      }))
    );
  }

  if (segmentId === 6) {
    return [
      ...STRONY_SPRZEDAZOWE.map((s) => ({
        url: `${BASE}${s.sciezka}`, lastModified: dataStrony(s.sciezka), changeFrequency: s.changeFrequency, priority: s.priority,
      })),
      { url: `${BASE}/pomoc`, lastModified: dataStrony("/pomoc"), changeFrequency: "monthly" as const, priority: 0.8 },
      ...STRONY_POMOCY.map((s) => ({
        url: `${BASE}/pomoc/${s.slug}`, lastModified: dataStrony("/pomoc/[temat]"), changeFrequency: "monthly" as const, priority: 0.8,
      })),
      { url: `${BASE}/wzory`, lastModified: dataStrony("/wzory"), changeFrequency: "weekly" as const, priority: 0.85 },
      ...WZORY.map((w) => ({
        url: `${BASE}/wzory/${w.slug}`, lastModified: dataStrony("/wzory/[pismo]"), changeFrequency: "monthly" as const, priority: 0.85,
      })),
    ];
  }

  if (SEGMENTY_JEDNOSTEK.includes(segmentId)) {
    const [wszystkie, data] = await Promise.all([idJednostek(), dataDanychJednostek()]);
    return jednostkiSegmentu(wszystkie, segmentId).map((j) => ({
      url: `${BASE}/instytucje/jednostka/${j.id}`,
      ...(data ? { lastModified: data } : {}),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));
  }

  return [];
}
