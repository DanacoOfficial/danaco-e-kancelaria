import { describe, it, expect } from "vitest";
import { calculatePrice, filterAllowedAddons } from "./pricing";

/**
 * Testy zaktualizowane po simplification plans.ts (audyt 2026-05-30).
 *
 * Stara struktura (7 pakietów + 2 addony + overage) została zastąpiona przez
 * 3 outcome-named pakiety (basic/pro/pakiet-sprawy), flat fee, bez addonów.
 */
describe("calculatePrice", () => {
  describe("flat fee pricing", () => {
    it("zwraca 149 zł dla basic (Sprawdź sytuację)", () => {
      const r = calculatePrice("basic", [], []);
      expect(r.totalZl).toBe(149);
      expect(r.totalAmount).toBe(14900);
      expect(r.plan.id).toBe("basic");
    });

    it("zwraca 399 zł dla pro (Gotowe pismo) — domyślny pakiet", () => {
      const r = calculatePrice("pro", [], []);
      expect(r.totalZl).toBe(399);
      expect(r.plan.id).toBe("pro");
    });

    it("zwraca 549 zł dla pakiet-sprawy (Kompleksowa pomoc)", () => {
      const r = calculatePrice("pakiet-sprawy", [], []);
      expect(r.totalZl).toBe(549);
      expect(r.plan.id).toBe("pakiet-sprawy");
    });

    it("fallback na basic (po id, nie po pozycji) dla nieznanego planu", () => {
      const r = calculatePrice("nieistniejacy", [], []);
      expect(r.plan.id).toBe("basic");
      expect(r.totalZl).toBe(149);
    });
  });

  describe("addons (po simplification — pusta lista)", () => {
    it("ignoruje wszystkie addonIds — addons nie istnieją", () => {
      const r = calculatePrice("pro", ["lex-boost", "lex-boost-plus"], []);
      expect(r.addonsCost).toBe(0);
      expect(r.totalZl).toBe(399);
    });

    it("pusta lista addonów = 0 zł addonsCost", () => {
      const r = calculatePrice("basic", [], []);
      expect(r.addonsCost).toBe(0);
    });
  });

  describe("overage (po flat fee — zawsze 0)", () => {
    it("nie nalicza overage nawet przy dużym pliku (flat fee)", () => {
      const r = calculatePrice("basic", [], [{ size: 100 * 1024 * 1024 }]);
      expect(r.overageCost).toBe(0);
      expect(r.totalZl).toBe(149);
    });

    it("estimatedPages dalej liczony (do informacji), ale bez kosztu", () => {
      const r = calculatePrice("basic", [], [{ size: 25000 }]);
      expect(r.estimatedPages).toBe(10);
      expect(r.overageCost).toBe(0);
    });
  });

  describe("estimatedPages calculation", () => {
    it("estymuje 1 strone dla malego pliku", () => {
      const r = calculatePrice("pro", [], [{ size: 1000 }]);
      expect(r.estimatedPages).toBe(1);
    });

    it("estymuje 2 strony dla pliku 2500-5000 bajtow", () => {
      const r = calculatePrice("pro", [], [{ size: 5000 }]);
      expect(r.estimatedPages).toBe(2);
    });

    it("sumuje strony z wielu plikow", () => {
      const r = calculatePrice("pro", [], [
        { size: 2500 },
        { size: 2500 },
        { size: 5000 },
      ]);
      expect(r.estimatedPages).toBe(4);
    });
  });

  describe("totalAmount (grosze dla Stripe)", () => {
    it("mnozy totalZl przez 100 dla basic", () => {
      const r = calculatePrice("basic", [], []);
      expect(r.totalAmount).toBe(149 * 100);
    });

    it("mnozy totalZl przez 100 dla pro", () => {
      const r = calculatePrice("pro", [], []);
      expect(r.totalAmount).toBe(399 * 100);
    });

    it("mnozy totalZl przez 100 dla pakiet-sprawy", () => {
      const r = calculatePrice("pakiet-sprawy", [], []);
      expect(r.totalAmount).toBe(549 * 100);
    });
  });
});

describe("filterAllowedAddons", () => {
  it("zwraca pustą listę dla basic (brak dozwolonych addonów)", () => {
    const result = filterAllowedAddons("basic", ["lex-boost", "lex-boost-plus"]);
    expect(result).toEqual([]);
  });

  it("zwraca pustą listę dla pro (brak dozwolonych addonów)", () => {
    const result = filterAllowedAddons("pro", ["lex-boost"]);
    expect(result).toEqual([]);
  });

  it("zwraca pustą listę dla pakiet-sprawy (brak dozwolonych addonów)", () => {
    const result = filterAllowedAddons("pakiet-sprawy", ["lex-boost-plus"]);
    expect(result).toEqual([]);
  });

  it("zwraca oryginalna liste dla nieznanego planu (passthrough)", () => {
    const result = filterAllowedAddons("nieistnieje", ["lex-boost", "X"]);
    expect(result).toEqual(["lex-boost", "X"]);
  });

  it("zwraca pusta liste dla pustego wejscia", () => {
    const result = filterAllowedAddons("basic", []);
    expect(result).toEqual([]);
  });
});
