// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { BASE_PLANS, PREMIUM_PLAN } from "./plans";

// /cennik i /konsultacja biorą ceny z plans.ts; /jakie-sprawy ma własną kopię pilnowaną tym testem.
const KORZEN = join(__dirname, "..", "..");

function plikiZrodel(katalog: string): string[] {
  const wynik: string[] = [];
  for (const wpis of readdirSync(katalog, { withFileTypes: true })) {
    const s = join(katalog, wpis.name);
    if (wpis.isDirectory()) wynik.push(...plikiZrodel(s));
    else if (s.endsWith(".tsx") || s.endsWith(".ts")) wynik.push(s);
  }
  return wynik;
}

const STRONY = [
  ["/jakie-sprawy", "src/app/jakie-sprawy/page.tsx"],
] as const;

describe("/cennik bierze ceny z katalogu (SALES-01)", () => {
  const tresc = readFileSync(join(KORZEN, "src/app/cennik/page.tsx"), "utf8");

  it("pakiety, dodatki, rozbudowa i konsultacja z plans.ts, bez cen wpisanych w kod", () => {
    for (const nazwa of ["planPoId(", "dodatekPoId(", "ROZBUDOWA_ANALIZY.price", "PREMIUM_PLAN.price"]) {
      expect(tresc).toContain(nazwa);
    }
    expect(tresc.match(/price:\s*["`+]*\d/g) ?? []).toEqual([]);
  });

  it("plakietki cennika i /jakie-sprawy nie twierdzą popularności ani terminu bez danych", () => {
    for (const plik of ["src/app/cennik/page.tsx", "src/app/jakie-sprawy/page.tsx"]) {
      const t = readFileSync(join(KORZEN, plik), "utf8");
      expect(t, plik).not.toMatch(/Najpopularniejsz|★ Popularny|planowane Q[1-4]/);
    }
  });
});

// Konsultacja ekspercka (1000 zl) ma wlasna strone /konsultacja i celowo nie
// stoi w cenniku podstawowym — sprawdzamy ja osobno.

const cenyPlatne = BASE_PLANS.map((p) => p.price).filter((c) => c > 0);

describe("Zgodnosc cen miedzy plans.ts a stronami", () => {
  it("/konsultacja bierze cene ze wspolnego zrodla, wiec nie moze sie rozjechac", () => {
    const tresc = readFileSync(join(KORZEN, "src/app/konsultacja/page.tsx"), "utf8");
    expect(tresc).toContain("PREMIUM_PLAN");
    expect(tresc).toContain("{PREMIUM_PLAN.price}");
    // Wzorzec do nasladowania przez /cennik i /jakie-sprawy przy scalaniu kopii.
    expect(new RegExp(`\\b${PREMIUM_PLAN.price}\\b`).test(tresc)).toBe(false);
  });

  for (const [nazwa, sciezka] of STRONY) {
    it(`${nazwa} podaje wszystkie ceny z cennika`, () => {
      const tresc = readFileSync(join(KORZEN, sciezka), "utf8");
      const brakujace = cenyPlatne.filter(
        (c) => !new RegExp(`\\b${c}\\b`).test(tresc),
      );
      expect(brakujace, `ceny nieobecne na ${nazwa}`).toEqual([]);
    });

    it(`${nazwa} nie podaje ceny spoza cennika`, () => {
      const tresc = readFileSync(join(KORZEN, sciezka), "utf8");
      // Bierzemy tylko liczby stojace przy "zl" albo przy polu `price:`.
      const znalezione = new Set<number>();
      for (const m of tresc.matchAll(/price:\s*(\d{2,4})\b/g)) {
        znalezione.add(Number(m[1]));
      }
      const obce = [...znalezione].filter(
        (c) => c > 0 && !cenyPlatne.includes(c),
      );
      expect(obce, `ceny nieznane cennikowi na ${nazwa}`).toEqual([]);
    });
  }
});

// Zwrot „od NN zł” w zdaniach o naszej usłudze musi podawać cenę z katalogu; koszty cudze (opłaty sądowe) pomijamy.
describe("Zdania o cenie zgodne z cennikiem", () => {
  const WZOR = /(?:od|za|juz od|już od)\s+(\d{2,4})\s?zł/g;
  // Poza pakietami: eksport akt spraw na zamówienie, 499 zł netto (rejestr decyzji właściciela; Regulamin, FAQ).
  const CENY_USLUG_POZA_PAKIETAMI = [499];
  const dozwolone = new Set([
    ...[...BASE_PLANS, PREMIUM_PLAN].map((p) => p.price).filter((c) => c > 0),
    ...CENY_USLUG_POZA_PAKIETAMI,
  ]);

  // Slowa, po ktorych poznajemy, ze zdanie mowi o naszej usludze, a nie o
  // oplacie sadowej czy stawce adwokackiej.
  const NASZE = /(analiz|Analiz|pakiet|Pakiet|zamów|Zamów|zamow|pismo procesowe od nas)/;

  it("kazda kwota w zdaniu o NASZEJ usludze istnieje w cenniku", () => {
    const obce: string[] = [];
    for (const s of plikiZrodel(join(KORZEN, "src"))) {
      const tresc = readFileSync(s, "utf8");
      for (const m of tresc.matchAll(WZOR)) {
        const kwota = Number(m[1]);
        if (dozwolone.has(kwota)) continue;
        const okno = tresc.slice(Math.max(0, m.index - 70), m.index);
        if (!NASZE.test(okno)) continue;
        obce.push(`${s.replace(KORZEN, "")}: ${m[0]}`);
      }
    }
    expect(obce, "kwoty spoza cennika w zdaniach o naszej usludze").toEqual([]);
  });
});
