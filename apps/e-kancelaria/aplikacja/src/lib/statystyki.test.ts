// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import { readFile } from "fs/promises";

/**
 * Zaplecze czyta trzy niezależne źródła. Test pilnuje kształtu podsumowania
 * ruchu — to jedyne źródło spoza bazy i Stripe, więc jego rozjazd z kodem
 * strony nie odezwałby się nigdzie indziej.
 */
const PLIK = process.env.STATYSTYKI_PLIK || "/srv/danaco/e-kancelaria/serwis/statystyki/dzienne.json";

describe("podsumowanie ruchu ze zbieracza", () => {
  it("ma pola, których używa strona zaplecza", async () => {
    let surowe: string;
    try {
      surowe = await readFile(PLIK, "utf-8");
    } catch {
      // Na maszynie budującej bez zbieracza test nie ma czego sprawdzać.
      return;
    }
    const d = JSON.parse(surowe);

    expect(typeof d.wygenerowano).toBe("string");
    expect(Array.isArray(d.dni)).toBe(true);
    expect(Array.isArray(d.top_strony)).toBe(true);
    expect(Array.isArray(d.top_bledy)).toBe(true);
    expect(Array.isArray(d.top_odsylajacy)).toBe(true);

    for (const dzien of d.dni) {
      expect(dzien.dzien).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const pole of ["odslony", "goscie", "boty", "zasoby", "bledy_4xx", "bledy_5xx"]) {
        expect(typeof dzien[pole], `${dzien.dzien}.${pole}`).toBe("number");
      }
      expect(typeof dzien.lejek).toBe("object");
    }

    // Podsumowanie nie może zawierać adresów IP — liczymy gości po skrócie.
    expect(surowe).not.toMatch(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/);
  });

  it("liczba gości nie przekracza liczby odsłon", async () => {
    let d: { dni: Array<{ dzien: string; goscie: number; odslony: number }> };
    try {
      d = JSON.parse(await readFile(PLIK, "utf-8"));
    } catch {
      return;
    }
    for (const dzien of d.dni) {
      expect(dzien.goscie, dzien.dzien).toBeLessThanOrEqual(dzien.odslony);
    }
  });
});
