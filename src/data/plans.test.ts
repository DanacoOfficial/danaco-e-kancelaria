import { describe, it, expect } from "vitest";
import { BASE_PLANS, PREMIUM_PLAN, ADDONS, OVERAGE } from "./plans";

/**
 * Struktura cennika — stan po decyzji Operatora z 02.09.2026.
 *
 * Wcześniejsza wersja tych testów pilnowała trzech pakietów (audyt 2026-05-30).
 * Operator przywrócił sześć — Demo, Standard i Enterprise wróciły do sprzedaży,
 * a wraz z nimi nazwy typu "Analiza + Strategia". Testy pilnują teraz tego
 * stanu; padały od 02.09 i przez to nie chroniły już niczego.
 */
describe("BASE_PLANS — sześć pakietów wg decyzji Operatora", () => {
  it("ma DOKŁADNIE 6 pakietów bazowych", () => {
    expect(BASE_PLANS).toHaveLength(6);
    expect(BASE_PLANS.map((p) => p.id)).toEqual([
      "demo", "basic", "standard", "pro", "enterprise", "pakiet-sprawy",
    ]);
  });

  it("nazwy pakietów zgodne z cennikiem", () => {
    expect(BASE_PLANS.map((p) => p.name)).toEqual([
      "Demo", "Sprawdź sytuację", "Analiza + Strategia",
      "Gotowe pismo", "Analiza + Orzecznictwo", "Kompleksowa pomoc",
    ]);
    for (const p of BASE_PLANS) {
      expect(p.name).not.toMatch(/Lex Boost/i);
    }
  });

  it("ceny: 0 / 149 / 299 / 399 / 449 / 549 zł", () => {
    expect(BASE_PLANS.map((p) => p.price)).toEqual([0, 149, 299, 399, 449, 549]);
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

describe("ADDONS — pusta lista po simplification", () => {
  it("ADDONS jest pustym array (addony wbudowane w pakiety)", () => {
    expect(ADDONS).toEqual([]);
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
