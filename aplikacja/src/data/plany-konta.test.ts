import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PAKIETY_KREDYTOW, PLANY_KONTA, opisCenyPlanu } from "./plany-konta";
import { PRODUKTY, bruttoZNetto } from "../../../worker/src/lib/produkty";

const MB = 1024 * 1024;

describe("plany konta i kredyty: strona a katalog Workera", () => {
  it("przestrzeń, limit AI, cena netto i okres płatności jak w Workerze (Podstawowe: 12 × 15 zł netto)", () => {
    for (const p of PLANY_KONTA.filter((x) => x.id !== "bezplatne")) {
      const w = PRODUKTY[p.id];
      expect(w.nazwa).toBe(p.nazwa);
      expect(w.konto).toEqual({ przestrzenB: p.przestrzenMb * MB, zapytanAiTydzien: p.zapytanAiTydzien });
      expect(w.okresMiesiecy).toBe(p.okresMiesiecy);
      expect(w.cenaNettoGr).toBe(p.nettoMiesiecznieGr * (p.okresMiesiecy ?? 1));
      expect(w.cenaGr).toBe(bruttoZNetto(w.cenaNettoGr!));
      for (const c of p.cechy.filter((x) => w.zakres.includes(x))) expect(w.zakres).toContain(c);
    }
    expect(PLANY_KONTA.map((p) => [p.id, p.nettoMiesiecznieGr])).toEqual([
      ["bezplatne", 0], ["konto-podstawowe", 1_500], ["konto-premium", 4_900], ["konto-kancelaria", 25_900],
    ]);
  });

  it("pakiety kredytów: ceny 5, 25 i 50 zł jak w Workerze", () => {
    for (const k of PAKIETY_KREDYTOW) {
      expect(PRODUKTY[k.id].cenaGr).toBe(k.cenaGr);
      expect(PRODUKTY[k.id].zakres).toContain(k.opis);
    }
  });

  it("opis ceny: netto miesięcznie, Podstawowe z kwotą roczną", () => {
    expect(opisCenyPlanu(PLANY_KONTA[1])).toBe("15 zł netto / miesiąc, płatne rocznie: 180 zł netto / rok");
    expect(opisCenyPlanu(PLANY_KONTA[2])).toBe("49 zł netto / miesiąc");
    expect(opisCenyPlanu(PLANY_KONTA[3])).toBe("259 zł netto / miesiąc");
  });
});

/** Pliki źródłowe aplikacji (bez testów), które trafiają do przeglądarki albo na strony. */
function plikiZrodlowe(katalog: string): string[] {
  const wynik: string[] = [];
  for (const nazwa of readdirSync(katalog)) {
    const sciezka = path.join(katalog, nazwa);
    if (statSync(sciezka).isDirectory()) wynik.push(...plikiZrodlowe(sciezka));
    else if (/\.(tsx?|md|json)$/.test(nazwa) && !/\.test\.tsx?$/.test(nazwa)) wynik.push(sciezka);
  }
  return wynik;
}

describe("przelicznik kredytów pozostaje tajny", () => {
  it("kod i treści witryny nie zawierają przelicznika kredytów na zapytania", () => {
    const zrodla = plikiZrodlowe(path.join(__dirname, ".."));
    for (const plik of zrodla) {
      const tresc = readFileSync(plik, "utf8");
      expect(tresc, plik).not.toMatch(/KREDYTOW_NA_ZAPYTANIE|kosztZapytania/);
      expect(tresc, plik).not.toMatch(/25\s*kredyt\w*\s*(=|to|za)\s*(jedno|1)\s*zapytani/i);
      expect(tresc, plik).not.toMatch(/(jedno|1)\s*zapytanie\s*(=|to|kosztuje)\s*25\s*kredyt/i);
    }
  });
});
