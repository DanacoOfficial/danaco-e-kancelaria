// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
  useSearchParams: () => new URLSearchParams(),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const korzen = process.cwd();
const zrodlo = (plik: string) => readFileSync(path.resolve(korzen, plik), "utf8");
const PORADY = path.resolve(korzen, "src/app/porady");
const katalogiPorad = () =>
  readdirSync(PORADY, { withFileTypes: true })
    .filter((w) => w.isDirectory())
    .map((w) => w.name);

describe("strona miasta × temat: dane strukturalne i ceny", () => {
  it("emituje jeden węzeł Service z @id i dostawcą wskazanym przez @id organizacji", async () => {
    const { serviceOfferSchema, ORGANIZACJA_ID, CENNIK_WAZNY_DO } = await import("@/lib/schema");
    const wezel = serviceOfferSchema({
      serviceName: "Pozew o rozwód w Katowicach — gotowe pismo procesowe",
      description: "Opis",
      url: "/rozwod/katowice",
      cityName: "Katowice",
      price: 399,
    });
    expect(wezel["@type"]).toBe("Service");
    expect(wezel["@id"]).toBe("https://e-kancelaria.app/rozwod/katowice#usluga");
    expect(wezel.provider).toEqual({ "@id": ORGANIZACJA_ID });
    expect(wezel).not.toHaveProperty("priceRange");
    expect(wezel.offers.priceValidUntil).toBe(CENNIK_WAZNY_DO);
    // Identyfikator organizacji zgodny z węzłem w layoucie.
    expect(zrodlo("src/app/layout.tsx")).toContain(`"@id": "${ORGANIZACJA_ID}"`);
  });

  it("strona wysyła tylko jeden węzeł usługi (bez osobnego LocalBusiness)", () => {
    const strona = zrodlo("src/app/[topic]/[miasto]/page.tsx");
    expect(strona).not.toContain("localBusinessSchema(");
    expect(strona.match(/serviceOfferSchema\(/g)).toHaveLength(1);
  });

  it("nie zawiera literałów 399/149 w stronie miasta, tematach i nawigacji", () => {
    for (const plik of ["src/app/[topic]/[miasto]/page.tsx", "src/data/topics.ts", "src/components/layout/Navbar.tsx"]) {
      expect(zrodlo(plik), plik).not.toMatch(/\b(399|149)\b/);
    }
  });

  it("titleTemplate tematów bez roku", async () => {
    const { topics } = await import("@/data/topics");
    for (const t of topics) expect(t.titleTemplate, t.slug).not.toMatch(/20\d\d/);
  });
});

describe("porady: tytuł i dane strukturalne", () => {
  it("końcowy tytuł każdej porady ma najwyżej 60 znaków", async () => {
    const wyniki: string[] = [];
    for (const katalog of katalogiPorad()) {
      const modul = await import(`./porady/${katalog}/page.tsx`);
      const tytul = modul.metadata.title;
      const koncowy = typeof tytul === "string" ? `${tytul} | e-kancelaria.app` : tytul.absolute;
      if (koncowy.length > 60) wyniki.push(`${katalog}: ${koncowy.length}`);
    }
    expect(wyniki).toEqual([]);
  });

  it("logo wydawcy nie wskazuje na og-image.png", () => {
    for (const katalog of katalogiPorad()) {
      const t = zrodlo(`src/app/porady/${katalog}/page.tsx`);
      expect(t, katalog).not.toMatch(/logo[\s\S]{0,120}og-image\.png/);
    }
  });
});

describe("przekierowania, robots, nagłówki", () => {
  it("redirects() przekierowuje /sitemap.xml na /sitemap-index.xml", async () => {
    const konfiguracja = (await import("../../next.config")).default;
    const przekierowania = await konfiguracja.redirects!();
    const regula = przekierowania.find((r) => r.source === "/sitemap.xml");
    expect(regula?.destination).toBe("/sitemap-index.xml");
    expect([301, 308]).toContain((regula as { statusCode?: number }).statusCode ?? 308);
  });

  it("robots.txt nie blokuje stron z noindex, ale blokuje /api/ i /wynik/", () => {
    const robots = zrodlo("public/robots.txt");
    const reguly = robots.split("\n").filter((l) => /^Disallow:/i.test(l));
    expect(reguly).toContain("Disallow: /api/");
    expect(reguly).toContain("Disallow: /wynik/");
    for (const zakazane of ["/przepisy/orzeczenie/", "/przepisy/szukaj", "/instytucje/wlasciwosc"]) {
      expect(reguly.some((l) => l.includes(zakazane)), zakazane).toBe(false);
    }
  });

  it("headers() ustawia cache dla /media oraz krótszy dla logo i ikon", async () => {
    const konfiguracja = (await import("../../next.config")).default;
    const naglowki = await konfiguracja.headers!();
    const cache = (zrodlo_: string) =>
      naglowki.find((h) => h.source === zrodlo_)?.headers.find((x) => x.key === "Cache-Control")?.value;
    expect(cache("/media/:path*")).toBe("public, max-age=31536000, immutable");
    expect(cache("/logo-poziomy.svg")).toBe("public, max-age=86400");
    expect(cache("/icon-:rozmiar.png")).toBe("public, max-age=86400");
  });

  it("fonty dla zapisu LEX są śledzone przez outputFileTracingIncludes", async () => {
    const konfiguracja = (await import("../../next.config")).default;
    expect(konfiguracja.outputFileTracingIncludes?.["/api/konto/zapisz-lex"]).toEqual(["./assets/fonts/*.ttf"]);
  });
});

describe("układ wspólny", () => {
  it("global-error.tsx ma własny <html lang=\"pl\">", () => {
    expect(zrodlo("src/app/global-error.tsx")).toMatch(/<html lang="pl">/);
  });

  it("theme_color manifestu jest tą samą stałą co viewport.themeColor", async () => {
    const manifest = (await import("./manifest")).default;
    const { KOLOR_MOTYWU } = await import("@/lib/schema");
    expect(manifest().theme_color).toBe(KOLOR_MOTYWU);
    expect(zrodlo("src/app/layout.tsx")).toMatch(/media: "\(prefers-color-scheme: light\)", color: KOLOR_MOTYWU/);
  });

  it("layout bez gstatic, a beacon CF ładowany leniwie", () => {
    const layout = zrodlo("src/app/layout.tsx");
    expect(layout).not.toContain("fonts.gstatic.com\" crossOrigin");
    expect(layout).not.toMatch(/<link[^>]*gstatic/);
    expect(layout).toMatch(/id="cf-web-analytics"\s+strategy="lazyOnload"/);
  });

  it("/kontakt: openGraph.type = website, tytuł bez podwójnego sufiksu", async () => {
    const { legalPageMetadata } = await import("@/components/legal/LegalDocPage");
    const m = legalPageMetadata("kontakt");
    expect((m.openGraph as { type?: string }).type).toBe("website");
    expect(m.title).toEqual({ absolute: "Kontakt – e-kancelaria.app" });
  });

  it("manifest i widoki nie mają znaczników HowTo na wzorach ani planów liczbowych w precedensach", () => {
    expect(zrodlo("src/app/wzory/[pismo]/page.tsx")).not.toContain('"HowTo"');
    expect(zrodlo("src/app/precedensy/page.tsx")).not.toMatch(/plannedTotal|10-20/);
  });
});

describe("instytucje: metadane listy", () => {
  it("strona 1 bez zmian, strona 2 z noindex,follow", async () => {
    const { generateMetadata } = await import("./instytucje/page");
    const jeden = await generateMetadata({ searchParams: Promise.resolve({}) });
    expect(jeden.robots).toBeUndefined();
    expect(jeden.alternates?.canonical).toBe("https://e-kancelaria.app/instytucje");
    const dwa = await generateMetadata({ searchParams: Promise.resolve({ strona: "2" }) });
    expect(dwa.robots).toEqual({ index: false, follow: true });
  });
});

describe("nawigacja: linki porad w HTML przy zamkniętym menu", () => {
  it("zamknięte rozwijane menu zawiera linki w DOM, ukryte atrybutem hidden, z aria-expanded", async () => {
    const Navbar = (await import("@/components/layout/Navbar")).default;
    const html = renderToStaticMarkup(createElement(Navbar));
    expect(html).toContain('href="/porady/sprzeciw-od-nakazu-zaplaty"');
    expect(html).toMatch(/aria-expanded="false"[^>]*aria-controls="[^"]+"/);
    expect(html).toMatch(/id="[^"]+" hidden=""/);
  });

  it("przyciski akordeonów mobilnych mają aria-expanded i aria-controls", () => {
    const nav = zrodlo("src/components/layout/Navbar.tsx");
    for (const klucz of ["sprawy", "porady", "legalhub"]) {
      expect(nav).toContain(`aria-controls="mobile-akordeon-${klucz}"`);
      expect(nav).toContain(`id="mobile-akordeon-${klucz}" hidden={mobileAccordion !== "${klucz}"}`);
    }
  });
});

describe("zasoby: ładowanie odroczone", () => {
  it("odroczone widżety nie reagują na scroll", () => {
    expect(zrodlo("src/components/layout/OdroczoneWidzety.tsx")).toMatch(/INTERAKCJE = \["pointerdown", "keydown", "touchstart"\]/);
  });
});
