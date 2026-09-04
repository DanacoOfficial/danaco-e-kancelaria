import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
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

/**
 * Zwrot "od NN zl" stoi w 44 plikach — w metadanych strony glownej, na stronach
 * miejskich, w poradach. To najbardziej prawdopodobne miejsce, w ktorym zmiana
 * cennika zostanie zapomniana: cennik sie zmieni, a zdanie zostanie stare.
 *
 * Sprawdzone 04.09: na jednej stronie porad stalo "od 149 zl" przy cenniku
 * mowiacym 99 zl. Weszlo z zapisem stanu z 02.09, wiec ktos zaczal zmiane
 * cennika i jej nie dokonczyl. Klient czytal inna cene, niz naliczala kasa.
 *
 * Sprawdzane sa wylacznie zdania o NASZEJ usludze. Witryna slusznie podaje tez
 * koszty cudze — oplate sadowa 30 zl od wniosku o upadlosc, zaliczke na opinie
 * bieglych, rynkowe stawki adwokackie dla porownania — i te nie maja nic
 * wspolnego z cennikiem.
 */
describe("Zdania o cenie zgodne z cennikiem", () => {
  const WZOR = /(?:od|za|juz od|już od)\s+(\d{2,4})\s?zł/g;
  const dozwolone = new Set([...BASE_PLANS, PREMIUM_PLAN].map((p) => p.price).filter((c) => c > 0));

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
