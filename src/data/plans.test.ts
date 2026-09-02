import { describe, it, expect } from "vitest";
import { BASE_PLANS, PREMIUM_PLAN, ADDONS, OVERAGE } from "./plans";

/**
 * Struktura cennika — invariants po simplification audyt 2026-05-30.
 *
 * Te testy zapobiegają regresji do paradox-of-choice (7 pakietów + 2 addony).
 * Jeśli ktokolwiek doda kolejny pakiet bez aktualizacji audytu — test pada.
 */
describe("BASE_PLANS — invariants po simplification", () => {
  it("ma DOKŁADNIE 3 pakiety bazowe (basic, pro, pakiet-sprawy)", () => {
    expect(BASE_PLANS).toHaveLength(3);
    expect(BASE_PLANS.map((p) => p.id)).toEqual(["basic", "pro", "pakiet-sprawy"]);
  });

  it("każdy pakiet ma outcome-named nazwę (nie żargon produktowy)", () => {
    const names = BASE_PLANS.map((p) => p.name);
    expect(names).toEqual(["Sprawdź sytuację", "Gotowe pismo", "Kompleksowa pomoc"]);

    // Sanity check — żaden pakiet nie ma starych nazw typu "Analiza + Strategia"
    for (const p of BASE_PLANS) {
      expect(p.name).not.toMatch(/Lex Boost/i);
      expect(p.name).not.toMatch(/Analiza \+/i);
    }
  });

  it("ceny: 99 / 249 / 449 zł (zgodne z hero CTA)", () => {
    expect(BASE_PLANS.find((p) => p.id === "basic")?.price).toBe(99);
    expect(BASE_PLANS.find((p) => p.id === "pro")?.price).toBe(249);
    expect(BASE_PLANS.find((p) => p.id === "pakiet-sprawy")?.price).toBe(449);
  });

  it("DEFAULT plan (pro) jest na drugiej pozycji — używany jako fallback w pricing.ts", () => {
    expect(BASE_PLANS[1].id).toBe("pro");
    expect(BASE_PLANS[1].name).toBe("Gotowe pismo");
  });

  it("żaden pakiet nie ma addonsAllowed — addony przeniesione do features pakietu", () => {
    for (const p of BASE_PLANS) {
      expect(p.addonsAllowed).toEqual([]);
    }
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
