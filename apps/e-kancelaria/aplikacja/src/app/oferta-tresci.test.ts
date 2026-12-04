// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BASE_PLANS } from "@/data/plans";

// Strony w src/app poza poradnikami: zdania z ceną „od 149 zł” nie mogą obiecywać pisma bez jego ceny (UI05).
function strony(katalog: string): string[] {
  return readdirSync(katalog).flatMap((n) => {
    const p = path.join(katalog, n);
    if (statSync(p).isDirectory()) return n === "porady" ? [] : strony(p);
    return /\.(tsx|ts)$/.test(n) && !n.includes(".test.") ? [p] : [];
  });
}

describe("ceny w treściach stron zgodne z katalogiem pakietów (UI05)", () => {
  const basic = BASE_PLANS.find((p) => p.id === "basic")!;
  const pro = BASE_PLANS.find((p) => p.id === "pro")!;

  it("katalog: najtańszy pakiet bez pisma, pismo od pakietu pro", () => {
    expect(Math.min(...BASE_PLANS.map((p) => p.price))).toBe(basic.price);
    expect(basic.price).toBe(149);
    expect(pro.price).toBe(399);
  });

  it("zdanie łączące gotowe pismo z „od 149 zł” podaje też cenę pakietu z pismem", () => {
    const bledy: string[] = [];
    for (const plik of strony(__dirname)) {
      for (const [i, linia] of readFileSync(plik, "utf8").split("\n").entries()) {
        if (/od 149 zł/i.test(linia) && /gotowe pism/i.test(linia) && !linia.includes(`${pro.price} zł`)) {
          bledy.push(`${path.relative(__dirname, plik)}:${i + 1}`);
        }
      }
    }
    expect(bledy).toEqual([]);
  });
});
