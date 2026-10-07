import { describe, it, expect } from "vitest";
import { BASE_PLANS, PREMIUM_PLAN, ADDONS, OVERAGE, PRODUKTY_DOKUPIENIA } from "./plans";

/**
 * Struktura cennika — stan po decyzji Operatora z 02.09.2026.
 *
 * Wcześniejsza wersja tych testów pilnowała trzech pakietów (audyt 2026-05-30).
 * Operator przywrócił sześć — Demo, Standard i Enterprise wróciły do sprzedaży,
 * a wraz z nimi nazwy typu "Analiza + Strategia". Testy pilnują teraz tego
 * stanu; padały od 02.09 i przez to nie chroniły już niczego.
 */
describe("BASE_PLANS — pięć pakietów wg decyzji Operatora", () => {
  it("ma DOKŁADNIE 5 pakietów bazowych", () => {
    expect(BASE_PLANS).toHaveLength(5);
    expect(BASE_PLANS.map((p) => p.id)).toEqual(["basic", "standard", "pro", "enterprise", "pakiet-sprawy",
    ]);
  });

  it("nazwy pakietów zgodne z cennikiem", () => {
    expect(BASE_PLANS.map((p) => p.name)).toEqual([
      "Sprawdź sytuację", "Analiza + Strategia",
      "Gotowe pismo", "Analiza + Orzecznictwo", "Kompleksowa pomoc",
    ]);
    for (const p of BASE_PLANS) {
      expect(p.name).not.toMatch(/Lex Boost/i);
    }
  });

  it("ceny: 149 / 299 / 399 / 449 / 549 zł", () => {
    expect(BASE_PLANS.map((p) => p.price)).toEqual([149, 299, 399, 449, 549]);
  });

  it("bez cichego przemapowania: cena pakietu jest tą, którą widzi kupujący", () => {
    expect(BASE_PLANS.find((p) => p.id === "standard")?.price).toBe(299);
    expect(BASE_PLANS.find((p) => p.id === "enterprise")?.price).toBe(449);
  });

  it("plakietkę 'Najpopularniejszy' nosi DOKŁADNIE jeden pakiet", () => {
    const ile = BASE_PLANS.filter((p) => p.badge === "Najpopularniejszy").length;
    expect(ile).toBe(1);
  });

  it("każdy pakiet ma min 4 features (klient widzi co dostaje)", () => {
    for (const p of BASE_PLANS) {
      expect(p.features.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("pro pakiet ma badge 'Najpopularniejszy' (psycho-marketing default)", () => {
    expect(BASE_PLANS.find((p) => p.id === "pro")?.badge).toBe("Najpopularniejszy");
  });
});

describe("PREMIUM_PLAN — konsultacja ekspercka, osobno", () => {
  it("ma id 'konsultacja-ekspercka' (backwards compatible deeplinks)", () => {
    expect(PREMIUM_PLAN.id).toBe("konsultacja-ekspercka");
  });

  it("cena 1000 zł, isPremium=true", () => {
    expect(PREMIUM_PLAN.price).toBe(1000);
    expect(PREMIUM_PLAN.isPremium).toBe(true);
  });

  it("nie jest w BASE_PLANS (osobny grid renderingu)", () => {
    expect(BASE_PLANS.find((p) => p.id === "konsultacja-ekspercka")).toBeUndefined();
  });
});

describe("ADDONS — rozszerzenia z cennika", () => {
  it("Lex Boost +99 zł i Lex Boost+ +199 zł", () => {
    expect(ADDONS.map((a) => [a.id, a.name, a.price])).toEqual([
      ["lex-boost", "Lex Boost", 99],
      ["lex-boost-plus", "Lex Boost+", 199],
    ]);
  });

  it("dostępność jak w cenniku („Dostępny dla”)", () => {
    const dozwolone = Object.fromEntries(BASE_PLANS.map((p) => [p.id, p.addonsAllowed]));
    expect(dozwolone).toEqual({
      basic: ["lex-boost"],
      standard: ["lex-boost", "lex-boost-plus"],
      pro: ["lex-boost", "lex-boost-plus"],
      enterprise: ["lex-boost-plus"],
      "pakiet-sprawy": ["lex-boost-plus"],
    });
    expect(PREMIUM_PLAN.addonsAllowed).toEqual([]);
  });

  it("każdy dozwolony dodatek istnieje w ADDONS", () => {
    for (const p of BASE_PLANS) {
      for (const id of p.addonsAllowed) expect(ADDONS.some((a) => a.id === id)).toBe(true);
    }
  });
});

describe("PRODUKTY_DOKUPIENIA — link w mailu z wynikiem", () => {
  it("Rozbudowa analizy 149 zł i dodatki w cenie z koszyka", () => {
    expect(PRODUKTY_DOKUPIENIA.map((p) => [p.id, p.price])).toEqual([
      ["rozbudowa-analizy", 149],
      ["lex-boost", 99],
      ["lex-boost-plus", 199],
    ]);
  });
});

describe("OVERAGE — flat fee, brak nadwyżek", () => {
  it("perExtraPage = 0 (flat fee policy)", () => {
    expect(OVERAGE.perExtraPage).toBe(0);
  });

  it("perExtraMb = 0 (flat fee policy)", () => {
    expect(OVERAGE.perExtraMb).toBe(0);
  });
});
