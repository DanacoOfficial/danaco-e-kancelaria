// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import { calculatePrice, filterAllowedAddons, kwotaZamowienia, nazwaZamowienia, normalizujDodatki, przelaczDodatek } from "./pricing";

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

  describe("addons — Lex Boost (+99) i Lex Boost+ (+199) z cennika", () => {
    it("dolicza cenę dodatku do pakietu", () => {
      const r = calculatePrice("pro", ["lex-boost-plus"], []);
      expect(r.addonsCost).toBe(199);
      expect(r.totalZl).toBe(598);
    });

    it("Lex Boost obok Lex Boost+ nie jest liczony drugi raz (ARCH-02)", () => {
      const r = calculatePrice("pro", ["lex-boost", "lex-boost-plus"], []);
      expect(r.addonsCost).toBe(199);
      expect(r.totalZl).toBe(598);
    });

    it("ignoruje nieznany identyfikator dodatku", () => {
      const r = calculatePrice("pro", ["vip"], []);
      expect(r.addonsCost).toBe(0);
    });

    it("pusta lista addonów = 0 zł addonsCost", () => {
      const r = calculatePrice("basic", [], []);
      expect(r.addonsCost).toBe(0);
    });
  });

  describe("cena ryczałtowa niezależna od rozmiaru plików", () => {
    it("nie nalicza nadwyżki nawet przy dużym pliku", () => {
      const r = calculatePrice("basic", [], [{ size: 100 * 1024 * 1024 }]);
      expect(r.totalZl).toBe(149);
    });

    it("estimatedPages dalej liczony (do informacji), ale bez kosztu", () => {
      const r = calculatePrice("basic", [], [{ size: 25000 }]);
      expect(r.estimatedPages).toBe(10);
      expect(r.totalZl).toBe(149);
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

describe("filterAllowedAddons — „Dostępny dla” z cennika", () => {
  it("Analiza (basic): tylko Lex Boost", () => {
    expect(filterAllowedAddons("basic", ["lex-boost", "lex-boost-plus"])).toEqual(["lex-boost"]);
  });

  it("Analiza + Pismo (pro): oba dodatki", () => {
    expect(filterAllowedAddons("pro", ["lex-boost", "lex-boost-plus"])).toEqual(["lex-boost", "lex-boost-plus"]);
  });

  it("Enterprise i Pakiet Sprawy: tylko Lex Boost+", () => {
    expect(filterAllowedAddons("enterprise", ["lex-boost", "lex-boost-plus"])).toEqual(["lex-boost-plus"]);
    expect(filterAllowedAddons("pakiet-sprawy", ["lex-boost", "lex-boost-plus"])).toEqual(["lex-boost-plus"]);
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

describe("kwotaZamowienia — kwota kasy i webhooka (grosze)", () => {
  it("pakiet bez dodatków", () => {
    expect(kwotaZamowienia("standard")).toBe(29900);
    expect(kwotaZamowienia("konsultacja-ekspercka")).toBe(100000);
  });

  it("pakiet z dozwolonymi dodatkami", () => {
    expect(kwotaZamowienia("basic", ["lex-boost"])).toBe(24800);
    expect(kwotaZamowienia("standard", ["lex-boost-plus"])).toBe(49800);
    expect(kwotaZamowienia("pakiet-sprawy", ["lex-boost-plus"])).toBe(74800);
  });

  it("dodatek niedozwolony dla pakietu albo nieznany → null", () => {
    expect(kwotaZamowienia("basic", ["lex-boost-plus"])).toBeNull();
    expect(kwotaZamowienia("enterprise", ["lex-boost"])).toBeNull();
    expect(kwotaZamowienia("konsultacja-ekspercka", ["lex-boost-plus"])).toBeNull();
    expect(kwotaZamowienia("pro", ["vip"])).toBeNull();
  });

  it("produkty dokupione po wyniku: rozbudowa 149 zł, dodatki w cenie z koszyka", () => {
    expect(kwotaZamowienia("rozbudowa-analizy")).toBe(14900);
    expect(kwotaZamowienia("lex-boost")).toBe(9900);
    expect(kwotaZamowienia("lex-boost-plus")).toBe(19900);
    expect(kwotaZamowienia("rozbudowa-analizy", ["lex-boost"])).toBeNull();
  });

  it("nieznany pakiet → null (bez cichego przemapowania)", () => {
    expect(kwotaZamowienia("demo")).toBeNull();
    expect(kwotaZamowienia("vip")).toBeNull();
  });

  it("Lex Boost razem z Lex Boost+ (zawierającym go) kosztuje tyle co sam Lex Boost+ (ARCH-02)", () => {
    expect(kwotaZamowienia("standard", ["lex-boost", "lex-boost-plus"])).toBe(49800);
    expect(kwotaZamowienia("pro", ["lex-boost-plus", "lex-boost"])).toBe(59800);
    expect(nazwaZamowienia("pro", ["lex-boost", "lex-boost-plus"])).toBe("Gotowe pismo + Lex Boost+");
  });

  it("powtórzony dodatek liczony raz", () => {
    expect(kwotaZamowienia("pro", ["lex-boost", "lex-boost"])).toBe(49800);
  });
});

describe("nazwaZamowienia — pozycja na rachunku", () => {
  it("nazwa pakietu i dodatków z cennika", () => {
    expect(nazwaZamowienia("pro", ["lex-boost"])).toBe("Gotowe pismo + Lex Boost");
    expect(nazwaZamowienia("rozbudowa-analizy")).toBe("Rozbudowa analizy");
    expect(nazwaZamowienia("konsultacja-ekspercka")).toBe("Konsultacja ekspercka");
  });
});

describe("normalizujDodatki i przelaczDodatek — Lex Boost+ zawiera Lex Boost (ARCH-02)", () => {
  it("normalizacja usuwa Lex Boost obok Lex Boost+ i powtórzenia", () => {
    expect(normalizujDodatki(["lex-boost", "lex-boost-plus", "lex-boost-plus"])).toEqual(["lex-boost-plus"]);
    expect(normalizujDodatki(["lex-boost"])).toEqual(["lex-boost"]);
  });

  it("wybór jednego dodatku zastępuje drugi, ponowny wybór go odznacza", () => {
    expect(przelaczDodatek(["lex-boost"], "lex-boost-plus")).toEqual(["lex-boost-plus"]);
    expect(przelaczDodatek(["lex-boost-plus"], "lex-boost")).toEqual(["lex-boost"]);
    expect(przelaczDodatek(["lex-boost"], "lex-boost")).toEqual([]);
    expect(przelaczDodatek([], "lex-boost")).toEqual(["lex-boost"]);
  });
});
