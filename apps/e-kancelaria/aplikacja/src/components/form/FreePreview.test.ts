// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { pozycjeCoOtrzymasz } from "./FreePreview";
import { BASE_PLANS, NAJTANSZY_PAKIET_ZE_STRATEGIA } from "@/data/plans";

describe("FreePreview — lista „co otrzymasz”", () => {
  it("dla pakietu basic nie obiecuje orzecznictwa ani strategii", () => {
    const tekst = pozycjeCoOtrzymasz("basic").join(" | ");
    expect(tekst).not.toMatch(/orzecznictw|strategi|ocen[ay] szans|wyroki/i);
    expect(pozycjeCoOtrzymasz("basic")).toEqual(BASE_PLANS.find((p) => p.id === "basic")!.features);
  });

  it("bez znanego pakietu pozycje wyższych pakietów mają dopisek „od pakietu …”", () => {
    const pozycje = pozycjeCoOtrzymasz(null);
    for (const wzor of [/strategi/i, /orzecznictw/i, /pismo/i]) {
      const p = pozycje.find((x) => wzor.test(x));
      expect(p, String(wzor)).toMatch(/od pakietu/);
    }
    expect(pozycje.join(" ")).toContain(NAJTANSZY_PAKIET_ZE_STRATEGIA.name);
  });
});
