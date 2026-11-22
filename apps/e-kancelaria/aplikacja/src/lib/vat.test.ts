// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { STAWKA_VAT_PROC, bruttoZNetto, kwotaZGroszami, rozbicieVat } from "./vat";
import { STAWKA_VAT_PROC as STAWKA_WORKERA, bruttoZNetto as bruttoWorkera } from "../../../worker/src/lib/produkty";

describe("VAT do cen netto z cennika (decyzja właściciela z 10.10.2026)", () => {
  it("149 zł netto to 183,27 zł brutto, VAT 34,27 zł", () => {
    expect(bruttoZNetto(14_900)).toBe(18_327);
    expect(rozbicieVat(14_900)).toEqual({ nettoGr: 14_900, vatGr: 3_427, bruttoGr: 18_327 });
  });

  it("ta sama stawka i to samo zaokrąglenie co w Workerze (kasa produktów i webhook)", () => {
    expect(STAWKA_VAT_PROC).toBe(STAWKA_WORKERA);
    for (let gr = 100; gr <= 300_000; gr += 37) expect(bruttoZNetto(gr)).toBe(bruttoWorkera(gr));
  });

  it("kwota z groszami do koszyka: separator tysięcy i przecinek", () => {
    expect(kwotaZGroszami(18_327)).toBe("183,27 zł");
    expect(kwotaZGroszami(123_000)).toBe("1 230,00 zł");
    expect(kwotaZGroszami(492, "eur")).toBe("4,92 €");
  });
});
