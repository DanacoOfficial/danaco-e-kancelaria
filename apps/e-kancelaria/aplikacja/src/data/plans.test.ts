// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import {
  BASE_PLANS, PREMIUM_PLAN, ADDONS, PRODUKTY_DOKUPIENIA, PLAKIETKA_PAKIETU_Z_PISMEM, NAJTANSZY_PAKIET_Z_PISMEM,
} from "./plans";

// Struktura cennika — stan po decyzji Operatora z 02.09.2026 (pięć pakietów bazowych, Demo wycofane 04.09.2026).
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

  it("żadna plakietka nie twierdzi popularności bez danych sprzedaży (audyt SALES 09.10)", () => {
    expect(BASE_PLANS.filter((p) => /popularn/i.test(p.badge ?? ""))).toEqual([]);
  });

  it("każdy pakiet ma min 4 features (klient widzi co dostaje)", () => {
    for (const p of BASE_PLANS) {
      expect(p.features.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("plakietka „Najtańszy z pismem” stoi przy najtańszym pakiecie z pismem procesowym", () => {
    const z = BASE_PLANS.filter((p) => p.badge === PLAKIETKA_PAKIETU_Z_PISMEM);
    expect(z.map((p) => p.id)).toEqual([NAJTANSZY_PAKIET_Z_PISMEM.id]);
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

describe("cena ryczałtowa — pakiety nie mają limitów stron ani megabajtów", () => {
  it("żaden pakiet nie ma pola docLimit", () => {
    for (const p of [...BASE_PLANS, PREMIUM_PLAN]) expect(p).not.toHaveProperty("docLimit");
  });
});
