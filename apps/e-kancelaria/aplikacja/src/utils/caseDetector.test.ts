// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import { detectCase, DEADLINES, DOCUMENT_CHECKLISTS } from "./caseDetector";

describe("detectCase", () => {
  describe("pismo-sad / nakaz zaplaty", () => {
    it("wykrywa nakaz zaplaty po slowie kluczowym", () => {
      const r = detectCase("Dostałem nakaz zapłaty z sądu");
      expect(r).not.toBeNull();
      expect(r?.categoryId).toBe("pismo-sad");
      expect(r?.subtypeId).toBe("nakaz-zaplaty");
      expect(r?.confidence).toBeGreaterThan(0);
    });

    it("wykrywa nakaz zaplaty bez diacritics", () => {
      const r = detectCase("mam nakaz zaplaty z e-sadu");
      expect(r?.subtypeId).toBe("nakaz-zaplaty");
    });

    it("wykrywa pozew jako subtype pismo-sad", () => {
      const r = detectCase("Ktoś mnie pozwał, przyszedł pozew do domu");
      expect(r?.categoryId).toBe("pismo-sad");
      expect(r?.subtypeId).toBe("pozew");
    });
  });

  describe("rozwod / alimenty", () => {
    it("wykrywa alimenty", () => {
      const r = detectCase("Były mąż nie płaci alimentów na dziecko");
      expect(r?.categoryId).toBe("rozwod");
      expect(r?.subtypeId).toBe("alimenty");
    });

    it("wykrywa rozwód z winy przy zdradzie", () => {
      const r = detectCase("Chcę rozwód z winy męża - zdrada");
      expect(r?.categoryId).toBe("rozwod");
      expect(r?.subtypeId).toBe("rozwod-z-wina");
    });

    it("wykrywa rozwód bez orzekania", () => {
      const r = detectCase("Zgodny rozwód za porozumieniem stron");
      expect(r?.categoryId).toBe("rozwod");
      expect(r?.subtypeId).toBe("rozwod-bez-orzekania");
    });
  });

  describe("praca", () => {
    it("wykrywa wypowiedzenie (zwolnienie)", () => {
      const r = detectCase("Dostałem wypowiedzenie umowy o pracę i chcę odwołania");
      expect(r?.categoryId).toBe("praca");
      expect(r?.subtypeId).toBe("zwolnienie");
    });

    it("wykrywa mobbing", () => {
      const r = detectCase("Doświadczam mobbingu i dyskryminacji w pracy");
      expect(r?.categoryId).toBe("praca");
      expect(r?.subtypeId).toBe("mobbing");
    });

    it("wykrywa zaległe wynagrodzenie", () => {
      const r = detectCase("Pracodawca nie płaci pensji od trzech miesięcy");
      expect(r?.categoryId).toBe("praca");
      expect(r?.subtypeId).toBe("wynagrodzenie");
    });
  });

  describe("windykacja", () => {
    it("wykrywa komornika", () => {
      const r = detectCase("Komornik zajął mi konto bankowe");
      expect(r?.categoryId).toBe("windykacja");
      expect(r?.subtypeId).toBe("komornik");
    });

    it("wykrywa wezwanie do zapłaty od firmy windykacyjnej", () => {
      const r = detectCase("Firma windykacyjna przysłała wezwanie do zapłaty");
      expect(r?.categoryId).toBe("windykacja");
      expect(r?.subtypeId).toBe("wezwanie-zaplaty");
    });

    it("wykrywa przedawnienie", () => {
      const r = detectCase("Stary dług - myślę że przedawniony");
      expect(r?.categoryId).toBe("windykacja");
      expect(r?.subtypeId).toBe("przedawnienie");
    });
  });

  describe("edge cases", () => {
    it("zwraca null dla pustego stringa", () => {
      expect(detectCase("")).toBeNull();
    });

    it("zwraca null dla tekstu bez słów kluczowych", () => {
      expect(detectCase("Kompletnie losowy tekst bez kontekstu prawnego")).toBeNull();
    });

    it("jest case-insensitive", () => {
      const lower = detectCase("nakaz zapłaty");
      const upper = detectCase("NAKAZ ZAPŁATY");
      const mixed = detectCase("Nakaz Zapłaty");
      expect(lower?.subtypeId).toBe("nakaz-zaplaty");
      expect(upper?.subtypeId).toBe("nakaz-zaplaty");
      expect(mixed?.subtypeId).toBe("nakaz-zaplaty");
    });

    it("confidence nie przekracza 95", () => {
      const r = detectCase("nakaz zapłaty sprzeciw upominawczy nakazowy e-sąd");
      expect(r?.confidence).toBeLessThanOrEqual(95);
    });

    it("wybiera wariant z najwyzszym score przy kilku dopasowaniach", () => {
      // "nakaz zapłaty" (weight 15, 1 match = 15) powinien wygrać z ogólnym "pismo z sądu" (weight 10)
      const r = detectCase("Dostałem pismo z sądu - nakaz zapłaty");
      expect(r?.subtypeId).toBe("nakaz-zaplaty");
    });
  });

  describe("DEADLINES data integrity", () => {
    it("nakaz-zaplaty ma 14 dni", () => {
      const d = DEADLINES["nakaz-zaplaty"];
      expect(d).toBeDefined();
      expect(d[0].days).toBe(14);
      expect(d[0].urgent).toBe(true);
    });

    it("zwolnienie ma 21 dni (art. 264 KP)", () => {
      const d = DEADLINES.zwolnienie;
      expect(d[0].days).toBe(21);
    });

    it("kasacja: dwa miesiące (art. 398^5 § 1 KPC), nie 60 dni", () => {
      const d = DEADLINES.kasacja;
      expect(d[0].okres).toBe("2 miesiące");
    });

    it("każdy termin ma brzmienie do wyświetlenia zgodne z liczbą dni albo miesięcy", () => {
      for (const [, items] of Object.entries(DEADLINES)) {
        for (const item of items) {
          expect(item.okres).toMatch(item.okres.endsWith("dni") ? new RegExp(`^${item.days} dni$`) : /^\d+ miesiące?$/);
        }
      }
    });

    it("wszystkie urgent deadlines są <= 21 dni", () => {
      for (const [, items] of Object.entries(DEADLINES)) {
        for (const item of items) {
          if (item.urgent) {
            expect(item.days).toBeLessThanOrEqual(21);
          }
        }
      }
    });
  });

  describe("DOCUMENT_CHECKLISTS data integrity", () => {
    it("nakaz-zaplaty ma wymagane dokumenty", () => {
      const c = DOCUMENT_CHECKLISTS["nakaz-zaplaty"];
      expect(c).toBeDefined();
      const required = c.filter(d => d.required);
      expect(required.length).toBeGreaterThan(0);
    });

    it("rozwod-bez-orzekania wymaga aktu małżeństwa", () => {
      const c = DOCUMENT_CHECKLISTS["rozwod-bez-orzekania"];
      const aktMarriage = c.find(d => d.doc.toLowerCase().includes("małżeństwa"));
      expect(aktMarriage?.required).toBe(true);
    });
  });
});
