// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { ANALIZA, WYSZUKIWARKA, policzWywolanie, znacznikUslugi } from "./uslugi-ai";

// Rejestr decyzji właściciela § 14 pkt 1: żadnych stałych limitów dobowych ani sztucznego skracania odpowiedzi;
// zostaje wyłącznie ochrona przed nadużyciem z jednego adresu (licznik na minutę, odpowiedź 429).
describe("usługi AI: brak limitów biznesowych", () => {
  it("czat nie ma limitu dobowego na adres", () => {
    expect(ANALIZA.limitDzienny).toBeNull();
    const klucz = "198.51.100.7:test-dobowy";
    const bezLimituNaMinute = { ...ANALIZA, oknoMs: 1, limitWOknie: 1000 };
    for (let i = 0; i < 50; i++) {
      expect(policzWywolanie(bezLimituNaMinute, klucz).przekroczony).toBeNull();
    }
  });

  it("licznik na minutę (ochrona przed nadużyciem) zostaje", () => {
    const klucz = "198.51.100.8:test-minutowy";
    const wyniki = Array.from({ length: ANALIZA.limitWOknie + 1 }, () => policzWywolanie(ANALIZA, klucz).przekroczony);
    expect(wyniki.slice(0, ANALIZA.limitWOknie).every((w) => w === null)).toBe(true);
    expect(wyniki[ANALIZA.limitWOknie]).toBe("okno");
  });

  it("wyszukiwarka nie narzuca sufitu tokenów odpowiedzi (długość z promptu)", () => {
    expect(WYSZUKIWARKA.maksTokenowOdpowiedzi).toBeNull();
    expect(znacznikUslugi(WYSZUKIWARKA)).not.toHaveProperty("max_tokens");
  });
});
