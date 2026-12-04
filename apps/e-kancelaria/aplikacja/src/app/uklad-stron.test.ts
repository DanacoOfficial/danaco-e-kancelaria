// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const zrodlo = (plik: string) => readFileSync(path.resolve(process.cwd(), "src", plik), "utf8");

function plikiZrodel(katalog: string): string[] {
  return readdirSync(katalog, { withFileTypes: true }).flatMap((w) => {
    const p = path.join(katalog, w.name);
    if (w.isDirectory()) return plikiZrodel(p);
    return /\.(tsx?|css)$/.test(w.name) && !/\.test\./.test(w.name) ? [p] : [];
  });
}

describe("dostępność przycisków", () => {
  it("przycisk nie traci nazwy w czasie ładowania (sam wskaźnik zamiast etykiety tekstowej)", () => {
    const pliki = plikiZrodel(path.resolve(process.cwd(), "src")).filter((p) => p.endsWith(".tsx"));
    const bez = pliki.filter((p) => /\? <Loader2[^>]*\/> : ["`]/.test(readFileSync(p, "utf8")));
    expect(bez.map((p) => path.relative(process.cwd(), p))).toEqual([]);
  });
});

describe("struktura dostępności (axe best-practice)", () => {
  it("karty sądów na stronie miasta mają różne identyfikatory nagłówków", async () => {
    const { idKartySadu } = await import("@/components/city/LocalCourtCard");
    expect(idKartySadu("Sąd Okręgowy w Warszawie")).toBe("karta-sadu-sad-okregowy-w-warszawie");
    expect(idKartySadu("Sąd Okręgowy Warszawa-Praga w Warszawie")).not.toBe(idKartySadu("Sąd Okręgowy w Warszawie"));
    expect(idKartySadu("Sąd Rejonowy w Łodzi")).toBe("karta-sadu-sad-rejonowy-w-lodzi");
  });

  it("każdy main ma cel odsyłacza „Przejdź do treści”", () => {
    const pliki = plikiZrodel(path.resolve(process.cwd(), "src")).filter((p) => p.endsWith(".tsx"));
    const bez = pliki.filter((p) => { const t = readFileSync(p, "utf8"); return /<main[\s>]/.test(t) && !t.includes('id="main-content"'); });
    expect(bez.map((p) => path.relative(process.cwd(), p))).toEqual([]);
  });

  it("nagłówek strony wyniku zachowuje rolę nagłówka, a stopka nie przeskakuje poziomu (h2)", () => {
    expect(zrodlo("app/wynik/[id]/page.tsx")).not.toMatch(/<h1\s+role="status"/);
    expect(zrodlo("components/layout/Footer.tsx")).not.toContain("<h3");
  });
});

describe("fokus klawiatury", () => {
  it("zaokrąglenie pierścienia fokusu nie nadpisuje klas rounded-* (reguła w @layer base)", () => {
    const css = zrodlo("app/globals.css");
    const bezWarstw = css.replace(/@layer base \{[^}]*\{[^}]*\}\s*\}/g, "");
    for (const blok of bezWarstw.matchAll(/:focus-visible[^{]*\{([^}]*)\}/g)) expect(blok[1]).not.toContain("border-radius");
    expect(css).toMatch(/@layer base \{\s*:focus-visible \{ border-radius: 4px; \}/);
  });
});

describe("tokeny kolorów", () => {
  it("każda zmienna --color-* użyta w kodzie jest zdefiniowana (inaczej kolor, ramka albo tło znikają)", () => {
    const pliki = plikiZrodel(path.resolve(process.cwd(), "src"));
    const definicje = new Set<string>();
    const uzycia = new Map<string, string>();
    for (const p of pliki) {
      const t = readFileSync(p, "utf8");
      for (const m of t.matchAll(/(--color-[a-z0-9-]+)\s*:/g)) definicje.add(m[1]);
      for (const m of t.matchAll(/var\((--color-[a-z0-9-]*[a-z0-9])[,)\s]/g)) if (!uzycia.has(m[1])) uzycia.set(m[1], path.relative(process.cwd(), p));
    }
    const brakujace = [...uzycia].filter(([n]) => !definicje.has(n)).map(([n, p]) => `${n} (${p})`);
    expect(brakujace).toEqual([]);
  });
});

// Regresje układu stron wykryte w przeglądzie na żywo 09.10.2026 (Playwright, 1440/768/390 px).
describe("układ stron", () => {
  it("/zgloszenie: opis i pytania strony są w main przed stopką, nie pod stopką", () => {
    const kreator = zrodlo("app/zgloszenie/Kreator.tsx");
    const strona = zrodlo("app/zgloszenie/page.tsx");
    expect(kreator.indexOf("{children}")).toBeGreaterThan(0);
    expect(kreator.indexOf("{children}")).toBeLessThan(kreator.indexOf("</main>"));
    expect(kreator.indexOf("</main>")).toBeLessThan(kreator.indexOf("<Footer />"));
    const otwarcie = strona.indexOf("<Kreator>");
    const zamkniecie = strona.indexOf("</Kreator>");
    expect(otwarcie).toBeGreaterThan(0);
    expect(strona.indexOf("<section")).toBeGreaterThan(otwarcie);
    expect(strona.lastIndexOf("</section>")).toBeLessThan(zamkniecie);
  });

  it("/zgloszenie: H1, wstęp, kroki i FAQ są w HTML serwera — poza granicą Suspense, z useSearchParams tylko w kreatorze", () => {
    const kreator = zrodlo("app/zgloszenie/Kreator.tsx");
    const strona = zrodlo("app/zgloszenie/page.tsx");
    // Strona jest komponentem serwerowym z H1 i FAQ w treści przekazanej jako children.
    expect(strona).not.toContain('"use client"');
    expect(strona).toContain("<h1");
    expect(strona).toContain("Najczęstsze pytania przed zamówieniem");
    // Granica Suspense obejmuje tylko ZgloszeniePage; Navbar, main, children i Footer są poza nią.
    const wrapper = kreator.slice(kreator.indexOf("export default function Kreator"), kreator.indexOf("function ZgloszeniePage"));
    const od = wrapper.indexOf("<Suspense");
    const doKonca = wrapper.indexOf("</Suspense>");
    expect(od).toBeGreaterThan(0);
    expect(wrapper.indexOf("<ZgloszeniePage")).toBeGreaterThan(od);
    expect(wrapper.indexOf("<ZgloszeniePage")).toBeLessThan(doKonca);
    for (const poza of ["<Navbar />", "{children}", "<Footer />"]) {
      const i = wrapper.indexOf(poza);
      expect(i, poza).toBeGreaterThan(0);
      expect(i < od || i > doKonca, `${poza} poza Suspense`).toBe(true);
    }
    // useSearchParams zostaje wyłącznie w interaktywnym kreatorze, a ZgloszeniePage nie renderuje stałej treści strony.
    const kreatorKod = kreator.slice(kreator.indexOf("function ZgloszeniePage"));
    expect(kreatorKod).toContain("useSearchParams()");
    expect(kreatorKod).not.toContain("{children}");
    expect(wrapper).not.toContain("useSearchParams()");
    // Czat nie zasłania przycisków kreatora (R20).
    expect(kreatorKod).toContain("data-czat-omija");
  });

  it("LexArena: akcent pakietu jest kolorem szesnastkowym, bo karta dopisuje do niego kanał alfa", () => {
    const strona = zrodlo("app/lexarena/page.tsx");
    expect(strona).toContain("`${accent}1A`");
    const funkcja = strona.slice(strona.indexOf("const colorToBg"), strona.indexOf("};", strona.indexOf("const colorToBg")));
    for (const m of funkcja.matchAll(/return "([^"]+)"/g)) expect(m[1]).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it("dekoracyjne liczby i znaki marki są poza tekstem strony (kontrast 1,05–1,6:1 liczony przez axe)", () => {
    expect(zrodlo("app/not-found.tsx")).toContain('data-numer="404"');
    for (const plik of ["app/pro-bono/page.tsx", "app/jakie-sprawy/page.tsx", "app/legal-atlas/page.tsx", "app/wkrotce/page.tsx"]) {
      expect(zrodlo(plik)).not.toMatch(/<span className="text-\[var\(--color-brand-gold\)\]">\.app<\/span>/);
    }
  });

  it("przyciski z białym tekstem nie jaśnieją przy najechaniu do jasnego złota (2,4:1)", () => {
    for (const plik of ["app/cennik/page.tsx", "components/layout/Footer.tsx", "app/jak-to-dziala/page.tsx"]) {
      expect(zrodlo(plik)).not.toContain("hover:bg-[var(--color-brand-gold-hover)]");
    }
  });

  it("panel DanacoLex: formularz repozytorium zawija przycisk przy 390 px (wychodził 9 px poza ekran)", () => {
    const strona = zrodlo("app/panel/baza-lex/page.tsx");
    expect(strona).toContain('className="sm:col-span-2 flex flex-wrap gap-2"');
    expect(strona).toContain("flex-1 min-w-[12rem]");
  });

  it("wzory pism i poradniki z rejestru: main z celem „Przejdź do treści”, jeden H1, bez nakładek i bez pliku do pobrania (K2)", () => {
    for (const plik of ["app/wzory/page.tsx", "app/wzory/[pismo]/page.tsx", "components/porady/PoradnikZRejestru.tsx"]) {
      const t = zrodlo(plik);
      expect(t, plik).toContain('id="main-content"');
      expect((t.match(/<h1[\s>]/g) ?? []).length, plik).toBe(1);
      expect(t, plik).not.toMatch(/\bfixed\b|\bdownload\b|\.docx|\.pdf/);
    }
    for (const plik of ["components/wzory/PanelUslugi.tsx", "components/wzory/PismoWPoradniku.tsx", "components/wzory/WzorTekst.tsx"]) {
      expect(zrodlo(plik), plik).not.toMatch(/\bfixed\b|\bdownload\b|\.docx|\.pdf/);
    }
  });

  it("panel: plan bez zapytań AI (limit 0) nie jest opisany jako „bez limitu”", () => {
    expect(zrodlo("components/konto/PlanKontaKarta.tsx")).not.toContain("Bez limitu w planie");
  });

  it("rejestracja podaje ważność odsyłacza zgodną z Workerem (signup-verify: 24 h)", () => {
    const worker = readFileSync(path.resolve(process.cwd(), "..", "worker", "src", "routes", "auth.ts"), "utf8");
    expect(worker).toContain('"signup-verify": 24 * 60 * 60 * 1000');
    expect(zrodlo("app/rejestracja/page.tsx")).toContain("Odsyłacz jest ważny 24 godziny");
    expect(zrodlo("app/rejestracja/page.tsx")).not.toMatch(/30 minut/);
  });

  it("pasek nawigacji: nieprzewinięty jest prawie kryjący, a menu mobilne przylega do niego także po przewinięciu", () => {
    const pasek = zrodlo("components/layout/Navbar.tsx");
    expect(pasek).not.toContain('"bg-[#0c1f14]/60 backdrop-blur-xl"');
    expect(pasek).toContain('${isScrolled ? "top-14 lg:top-[60px]" : "top-16 lg:top-[72px]"}');
    expect(pasek).toContain('isScrolled ? "h-14 lg:h-[60px]" : "h-16 lg:h-[72px]"');
  });

  it("kreator: zmiana kroku przewija do początku formularza (przy 390 px klient zostawał przy stopce)", () => {
    const kreator = zrodlo("app/zgloszenie/Kreator.tsx");
    expect(kreator).toMatch(/poczatekFormularza\.current\?\.scrollIntoView\(\{ block: "start" \}\);\s*\}, \[step\]\);/);
    expect(kreator).toContain('<div ref={poczatekFormularza} className="scroll-mt-24">');
  });
});
