// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PAKIETY_KREDYTOW, PLANY_KONTA, WALUTA_KONTA, opisCenyKredytow, opisCenyPlanu } from "./plany-konta";
import { CENA_EKSPORTU_NETTO_GR as CENA_EKSPORTU_WORKERA, PRODUKTY, bruttoZNetto } from "../../../worker/src/lib/produkty";
import { CENA_EKSPORTU_NETTO_GR } from "@/lib/konto";

const MB = 1024 * 1024;

describe("plany konta i kredyty: strona a katalog Workera", () => {
  it("przestrzeń, limit AI, cena netto w EUR i okres płatności jak w Workerze (Podstawowe: 12 × 4 € netto)", () => {
    for (const p of PLANY_KONTA.filter((x) => x.id !== "bezplatne")) {
      const w = PRODUKTY[p.id];
      expect(w.nazwa).toBe(p.nazwa);
      expect(w.konto).toEqual({ przestrzenB: p.przestrzenMb * MB, zapytanAiTydzien: p.zapytanAiTydzien });
      expect(w.okresMiesiecy).toBe(p.okresMiesiecy);
      expect(w.cenaNettoGr).toBe(p.nettoMiesiecznieGr * (p.okresMiesiecy ?? 1));
      expect(w.cenaGr).toBe(bruttoZNetto(w.cenaNettoGr!));
      expect(w.waluta).toBe(WALUTA_KONTA);
      for (const c of p.cechy.filter((x) => w.zakres.includes(x))) expect(w.zakres).toContain(c);
    }
    expect(PLANY_KONTA.map((p) => [p.id, p.nettoMiesiecznieGr])).toEqual([
      ["bezplatne", 0], ["konto-podstawowe", 400], ["konto-premium", 1_200], ["konto-kancelaria", 6_000],
    ]);
  });

  it("pakiety kredytów: ceny netto 2, 6 i 12 € jak w Workerze, do Stripe brutto = netto × 1,23", () => {
    for (const k of PAKIETY_KREDYTOW) {
      expect(PRODUKTY[k.id].cenaNettoGr).toBe(k.nettoGr);
      expect(PRODUKTY[k.id].cenaGr).toBe(bruttoZNetto(k.nettoGr));
      expect(PRODUKTY[k.id].waluta).toBe(WALUTA_KONTA);
      expect(PRODUKTY[k.id].zakres).toContain(k.opis);
    }
    expect(PAKIETY_KREDYTOW.map((k) => [k.id, k.nettoGr, PRODUKTY[k.id].cenaGr])).toEqual([
      ["kredyty-zapytanie", 200, 246], ["kredyty-100", 600, 738], ["kredyty-200", 1_200, 1_476],
    ]);
    expect(PAKIETY_KREDYTOW.map(opisCenyKredytow)).toEqual(["2 € netto", "6 € netto", "12 € netto"]);
  });

  it("cena eksportu danych konta jak w Workerze: 499 zł netto", () => {
    expect(CENA_EKSPORTU_NETTO_GR).toBe(49_900);
    expect(CENA_EKSPORTU_WORKERA).toBe(CENA_EKSPORTU_NETTO_GR);
  });

  it("opis ceny: netto miesięcznie, Podstawowe z kwotą roczną", () => {
    expect(opisCenyPlanu(PLANY_KONTA[1])).toBe("4 € netto / miesiąc, płatne rocznie: 48 € netto / rok");
    expect(opisCenyPlanu(PLANY_KONTA[2])).toBe("12 € netto / miesiąc");
    expect(opisCenyPlanu(PLANY_KONTA[3])).toBe("60 € netto / miesiąc");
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
      expect(tresc, plik).not.toMatch(/KREDYTOW_NA_ZAPYTANIE|kosztZapytania|KREDYTY_CZYNNOSCI|kredytyCzynnosci|lib\/przelicznik/);
      expect(tresc, plik).not.toMatch(/25\s*kredyt\w*\s*(=|to|za)\s*(jedno|1)\s*zapytani/i);
      expect(tresc, plik).not.toMatch(/(jedno|1)\s*zapytanie\s*(=|to|kosztuje)\s*25\s*kredyt/i);
    }
  });
});
