import type { MetadataRoute } from "next";
import { cities } from "@/data/cities";
import { AKTY_PRZEPISOW, adresArtykulu } from "@/data/przepisy";
import { topics } from "@/data/topics";
import { precedensy } from "@/data/precedensy";
import { LEGAL_URLS } from "@/data/legal/url-mapping";
import { PORADY } from "@/data/porady";
import { dataStrony, dataPrzepisow, dataMiastaTematu, dataMiasta } from "@/lib/daty-zmian";
import { PRIORYTET_INDEKSACJI } from "@/data/priorytet-indeksacji";
import { STRONY_POMOCY } from "@/data/landing-pomoc";
import { WZORY } from "@/data/tresci";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";

// Segmenty map witryny — wspólne dla /sitemap/[id].xml i /sitemap-index.xml.
// 4: hub przepisów i kodeksy, 5: artykuły (osobna mapa od 07.10.2026 — Google nie pobierał artykułów z 4.xml),
// 6: adresy priorytetowe (jeszcze niezindeksowane i huby; ta sama pozycja może być też w mapie swojej grupy).
export const SEGMENTY_MAPY = [0, 1, 2, 3, 4, 5, 6];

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
      { url: `${BASE}/`,                  lastModified: dataStrony("/"), changeFrequency: "weekly",  priority: 1.0 },
      { url: `${BASE}/jak-to-dziala`,     lastModified: dataStrony("/jak-to-dziala"), changeFrequency: "monthly", priority: 0.9 },
      { url: `${BASE}/cennik`,            lastModified: dataStrony("/cennik"), changeFrequency: "weekly",  priority: 0.9 },
      { url: `${BASE}/konsultacja`,       lastModified: dataStrony("/konsultacja"), changeFrequency: "monthly", priority: 0.7 },
      { url: `${BASE}/jakie-sprawy`,      lastModified: dataStrony("/jakie-sprawy"), changeFrequency: "monthly", priority: 0.8 },
      { url: `${BASE}/uslugi`,            lastModified: dataStrony("/uslugi"), changeFrequency: "weekly",  priority: 0.9 },
      { url: `${BASE}/przyklad-analizy`,  lastModified: dataStrony("/przyklad-analizy"), changeFrequency: "monthly", priority: 0.9 },
      { url: `${BASE}/zgloszenie`,        lastModified: dataStrony("/zgloszenie"), changeFrequency: "monthly", priority: 0.9 },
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

    // Strony tematów /pomoc/<temat> (wejścia z kampanii i z poradników).
    const pomoc: MetadataRoute.Sitemap = [
      { url: `${BASE}/pomoc`, lastModified: dataStrony("/pomoc"), changeFrequency: "monthly", priority: 0.8 },
      ...STRONY_POMOCY.map((s) => ({
        url: `${BASE}/pomoc/${s.slug}`,
        lastModified: dataStrony("/pomoc/[temat]"),
        changeFrequency: "monthly" as const,
        priority: 0.8,
      })),
    ];

    return [...staticPages, ...pomoc, ...legalPages];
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
      // Wzory pism (architektura 12.10.2026, K3): w segmencie porad, żeby nie zmieniać listy map w kontroli GSC i Indexing API.
      { url: `${BASE}/wzory`, lastModified: dataStrony("/wzory"), changeFrequency: "weekly" as const, priority: 0.85 },
      ...WZORY.map((w) => ({
        url: `${BASE}/wzory/${w.slug}`,
        lastModified: dataStrony("/wzory/[pismo]"),
        changeFrequency: "monthly" as const,
        priority: 0.85,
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
    return PRIORYTET_INDEKSACJI.map((sciezka) => ({
      url: `${BASE}${sciezka}`, lastModified: dataAdresuPriorytetowego(sciezka), changeFrequency: "weekly" as const, priority: 0.8,
    }));
  }

  return [];
}
