// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { NAJTANSZY_PAKIET, NAJTANSZY_PAKIET_Z_PISMEM, NAJTANSZY_PAKIET_ZE_STRATEGIA } from "@/data/plans";

const zrodlo = (plik: string) => readFileSync(path.resolve(process.cwd(), "src", plik), "utf8");

// Cena „od …” stoi tylko przy zakresie pakietu, który za nią kupuje klient; pismo ma cenę pakietu z pismem.
describe("zakres przy cenie na stronie głównej i w stopce", () => {
  it("najtańszy pakiet nie zawiera pisma ani strategii, a pakiety z nimi są droższe", () => {
    expect(NAJTANSZY_PAKIET.features.join(" ")).not.toMatch(/pismo procesowe|strategi/i);
    expect(NAJTANSZY_PAKIET_Z_PISMEM.price).toBeGreaterThan(NAJTANSZY_PAKIET.price);
    expect(NAJTANSZY_PAKIET_ZE_STRATEGIA.price).toBeGreaterThan(NAJTANSZY_PAKIET.price);
  });

  it("karta cenowa bierze zakres z katalogu, bez listy z pismem i bez dawnej dopłaty za słowa", () => {
    const karta = zrodlo("components/landing/Pricing.tsx");
    expect(karta).toContain("PAKIET_KARTY.features.map");
    expect(karta).not.toMatch(/"Gotowe pismo procesowe"|"Strategia krok po kroku"|\+50%|do 1000 słów/);
  });

  it("stopka i kroki „Jak to działa” nie łączą pisma z ceną najtańszego pakietu ani nie obiecują DOCX", () => {
    expect(zrodlo("components/layout/Footer.tsx")).not.toMatch(/gotowe pismo procesowe w 15 minut\. Od 149 zł/);
    const kroki = zrodlo("components/landing/HowItWorks.tsx");
    expect(kroki).not.toMatch(/PDF i DOCX|pełna analiza, strategia działania i gotowe pismo/);
    expect(zrodlo("components/landing/CaseTypesGrid.tsx")).not.toContain("Każda analiza zawiera gotowe pismo procesowe");
  });
});
