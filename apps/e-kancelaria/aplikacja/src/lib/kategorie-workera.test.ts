import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { categories } from "@/data/categories";
import { KATEGORIE_WORKERA } from "@/lib/produkty";

// Kreator wysyła identyfikator kategorii wprost do Workera (POST /cases) i do kasy (/api/stripe/checkout).
function kategorieWorkera(): string[] {
  const zrodlo = readFileSync(path.resolve(__dirname, "../../../worker/src/routes/cases.ts"), "utf-8");
  const lista = zrodlo.match(/export const VALID_CATEGORIES = \[([\s\S]*?)\] as const;/);
  if (!lista) throw new Error("brak VALID_CATEGORIES w worker/src/routes/cases.ts");
  return [...lista[1].matchAll(/"([a-z-]+)"/g)].map((m) => m[1]);
}

describe("kategorie kreatora a kategorie przyjmowane przez Workera", () => {
  it("każda kategoria kreatora przechodzi walidację Workera (POST /cases)", () => {
    const worker = kategorieWorkera();
    expect(categories.map((c) => c.id).filter((id) => !worker.includes(id))).toEqual([]);
  });

  it("lista kasy witryny jest tą samą listą co w Workerze", () => {
    expect([...KATEGORIE_WORKERA].sort()).toEqual(kategorieWorkera().sort());
  });
});
