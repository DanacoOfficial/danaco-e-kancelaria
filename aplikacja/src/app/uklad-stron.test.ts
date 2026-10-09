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

  it("kreator: zmiana kroku przewija do początku formularza (przy 390 px klient zostawał przy stopce)", () => {
    const kreator = zrodlo("app/zgloszenie/Kreator.tsx");
    expect(kreator).toMatch(/poczatekFormularza\.current\?\.scrollIntoView\(\{ block: "start" \}\);\s*\}, \[step\]\);/);
    expect(kreator).toContain('<div ref={poczatekFormularza} className="scroll-mt-24">');
  });
});
