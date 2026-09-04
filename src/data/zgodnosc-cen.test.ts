import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BASE_PLANS, PREMIUM_PLAN } from "./plans";

/**
 * Ceny zyja w trzech niezaleznych kopiach: `src/data/plans.ts` oraz wlasne
 * tablice pakietow na stronach `/cennik` i `/jakie-sprawy`. Rozjazd juz raz
 * wyszedl na jaw — plakietka "Najpopularniejszy" wskazywala inny pakiet
 * w kazdej z kopii.
 *
 * Scalenie do jednego zrodla to osobna, wieksza zmiana. Do tego czasu ten test
 * zamienia cichy rozjazd w czerwony wynik: kazda cena z `plans.ts` musi dac sie
 * znalezc na obu stronach, a strony nie moga podawac ceny, ktorej cennik nie zna.
 */
const KORZEN = join(__dirname, "..", "..");
const STRONY = [
  ["/cennik", "src/app/cennik/page.tsx"],
  ["/jakie-sprawy", "src/app/jakie-sprawy/page.tsx"],
] as const;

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
