// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import { computeCaseStrength } from "./useCaseStrength";

// Czysta funkcja oceny (hook useCaseStrength tylko ją woła) — bez React renderera
describe("useCaseStrength (pure scoring logic)", () => {
  it("zwraca score 0 i level weak dla pustych odpowiedzi", () => {
    const r = computeCaseStrength({}, 0);
    expect(r.score).toBe(0);
    expect(r.level).toBe("weak");
    expect(r.label).toContain("Wymaga");
  });

  it("zawsze zwraca score w zakresie 0-100", () => {
    // Max wszystko
    const r = computeCaseStrength(
      {
        q1: "a", q2: "a", q3: "a", q4: "a",
        opis: "x".repeat(300),
        kwota: "1000",
        sygnatura: "I C 123/24",
      },
      10);
    expect(r.score).toBeLessThanOrEqual(100);
    expect(r.score).toBeGreaterThanOrEqual(0);
  });

  it("daje 10 pkt za każdą niepustą odpowiedź (max 40)", () => {
    const r1 = computeCaseStrength({ q1: "x" }, 0);
    const r4 = computeCaseStrength({ q1: "x", q2: "y", q3: "z", q4: "w" }, 0);
    const r6 = computeCaseStrength(
      { q1: "x", q2: "y", q3: "z", q4: "w", q5: "v", q6: "u" },
      0);
    expect(r4.score).toBeGreaterThan(r1.score);
    // Więcej niż 4 odpowiedzi nie zwiększa tej komponenty
    expect(r6.score).toBe(r4.score);
  });

  it("ignoruje puste stringi", () => {
    const r = computeCaseStrength({ q1: "", q2: "   ", q3: "x" }, 0);
    // Tylko q3 się liczy = 10 pkt
    expect(r.score).toBe(10);
  });

  it("daje bonus 15 pkt za opis > 200 znaków", () => {
    const opis = "x".repeat(250);
    const r = computeCaseStrength({ opis }, 0);
    // 10 za odpowiedź + 15 za opis > 200
    expect(r.score).toBe(25);
  });

  it("daje bonus 10 pkt za opis 100-200 znaków", () => {
    const opis = "x".repeat(150);
    const r = computeCaseStrength({ opis }, 0);
    expect(r.score).toBe(20); // 10 + 10
  });

  it("daje bonus 5 pkt za opis 30-100 znaków", () => {
    const opis = "x".repeat(50);
    const r = computeCaseStrength({ opis }, 0);
    expect(r.score).toBe(15); // 10 + 5
  });

  it("dodaje tip gdy opis jest krótki", () => {
    const r = computeCaseStrength({ opis: "x" }, 0);
    expect(r.tips.some((t) => t.includes("opis"))).toBe(true);
  });

  it("daje 20 pkt za 3+ plików, 10 pkt za 1-2", () => {
    const r0 = computeCaseStrength({}, 0);
    const r1 = computeCaseStrength({}, 1);
    const r3 = computeCaseStrength({}, 3);
    expect(r0.score).toBe(0);
    expect(r1.score).toBe(10);
    expect(r3.score).toBe(20);
  });

  it("dodaje tip gdy brak plików", () => {
    const r = computeCaseStrength({}, 0);
    expect(r.tips.some((t) => t.toLowerCase().includes("dokument"))).toBe(true);
  });

  it("rozpoznaje kwote w różnych polach", () => {
    const keys = ["kwota", "kwota-egz", "wartosc", "wps"];
    for (const key of keys) {
      const r = computeCaseStrength({ [key]: "1000" }, 0);
      expect(r.score).toBe(20); // 10 (answer) + 10 (kwota bonus)
    }
  });

  it("dodaje tip gdy brak kwoty", () => {
    const r = computeCaseStrength({}, 0);
    expect(r.tips.some((t) => t.toLowerCase().includes("kwot"))).toBe(true);
  });

  it("daje 5 pkt za sygnature", () => {
    const r = computeCaseStrength({ sygnatura: "I C 123/24" }, 0);
    expect(r.score).toBe(15); // 10 + 5
  });

  it("level strong dla score >= 70", () => {
    const r = computeCaseStrength(
      {
        q1: "a", q2: "a", q3: "a", q4: "a",  // 40
        opis: "x".repeat(250),  // +15
        kwota: "1000",  // +10
        sygnatura: "x",  // +5
      },
      3,  // +20
    );
    // 40+15+10+5+20 = 90
    expect(r.score).toBeGreaterThanOrEqual(70);
    expect(r.level).toBe("strong");
    expect(r.label).toContain("Komplet");
  });

  it("level medium dla score 40-69", () => {
    const r = computeCaseStrength(
      { q1: "a", q2: "a", q3: "a", q4: "a" },  // 40
      1,  // +10
    );
    // 40+10 = 50
    expect(r.score).toBeGreaterThanOrEqual(40);
    expect(r.score).toBeLessThan(70);
    expect(r.level).toBe("medium");
  });

  it("level weak dla score < 40", () => {
    const r = computeCaseStrength({ q1: "x" }, 0);
    expect(r.score).toBeLessThan(40);
    expect(r.level).toBe("weak");
  });
});

describe("teksty wskaźnika — kompletność, nie ocena sprawy", () => {
  it("żadna etykieta nie mówi o sile ani pozycji sprawy", async () => {
    const { TYTUL_KOMPLETNOSCI, OPIS_KOMPLETNOSCI } = await import("@/components/case/CaseStrengthMeter");
    const etykiety = [
      computeCaseStrength({}, 0).label,
      computeCaseStrength({ q1: "a", q2: "a", q3: "a", q4: "a" }, 1).label,
      computeCaseStrength({ q1: "a", q2: "a", q3: "a", q4: "a", opis: "x".repeat(250), kwota: "1", sygnatura: "x" }, 3).label,
    ];
    for (const t of [...etykiety, TYTUL_KOMPLETNOSCI]) expect(t).not.toMatch(/siła|mocna|pozycj|szans/i);
    expect(TYTUL_KOMPLETNOSCI).toMatch(/Kompletność/);
    expect(OPIS_KOMPLETNOSCI).toMatch(/Nie ocenia szans/);
  });
});

describe("pola kwoty z formularza", () => {
  it("kwota roszczenia (przedawnienie długu) liczy się jak każda inna kwota", () => {
    const r = computeCaseStrength({ "kwota-roszczenia": "6 200 zł" }, 0);
    expect(r.tips.join(" ")).not.toContain("Podaj kwotę sporu");
  });
});
