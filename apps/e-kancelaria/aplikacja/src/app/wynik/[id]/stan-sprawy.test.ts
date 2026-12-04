// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import {
  adresPonowieniaPlatnosci, adresTerminuKonsultacji, komunikatPlatnosci, komunikatStanuKoncowego,
} from "./stan-sprawy";
import { PREMIUM_PLAN } from "@/data/plans";

describe("Stan sprawy na stronie wyniku", () => {
  it("sprawa po zwrocie płatności kończy odpytywanie komunikatem zamiast 35 minut „analizy”", () => {
    expect(komunikatStanuKoncowego("refunded")).toMatch(/zwrócona/);
  });

  it("stany w toku i oczekiwania na płatność nie kończą odpytywania", () => {
    for (const status of ["pending", "paid", "analyzing"]) expect(komunikatStanuKoncowego(status)).toBeNull();
  });

  it("pending + oczekuje: rodzaj „czeka” z ostrzeżeniem przed ponowną płatnością", () => {
    const k = komunikatPlatnosci("pending", "oczekuje");
    expect(k?.rodzaj).toBe("czeka");
    expect(k?.tekst).toMatch(/nie płać ponownie/);
  });

  it("pending + nieudana: rodzaj „ponow” z przyciskiem", () => {
    const k = komunikatPlatnosci("pending", "nieudana");
    expect(k).toMatchObject({ rodzaj: "ponow", tekst: expect.stringMatching(/nie powiodła/) });
    expect(k?.przycisk).toBeTruthy();
  });

  it("pending + do_wyjasnienia: rodzaj „koncowy” z adresem wsparcia", () => {
    const k = komunikatPlatnosci("pending", "do_wyjasnienia");
    expect(k?.rodzaj).toBe("koncowy");
    expect(k?.tekst).toContain("support@e-kancelaria.app");
  });

  it("pending bez platnosc: komunikat dopiero po 2 minutach bez zmiany", () => {
    expect(komunikatPlatnosci("pending", null)).toBeNull();
    expect(komunikatPlatnosci("pending", undefined, false)).toBeNull();
    expect(komunikatPlatnosci("pending", null, true)).toMatchObject({ rodzaj: "ponow", tekst: "Zgłoszenie czeka na płatność." });
  });

  it("status inny niż pending albo brak pola: dotychczasowe zachowanie (analiza w toku)", () => {
    expect(komunikatPlatnosci("analyzing", "oczekuje")).toBeNull();
    expect(komunikatPlatnosci("paid", null, true)).toBeNull();
    expect(komunikatPlatnosci("pending", undefined)).toBeNull();
  });

  it("adres ponowienia niesie pakiet", () => {
    expect(adresPonowieniaPlatnosci("pro")).toBe("/zgloszenie?pakiet=pro");
    expect(adresPonowieniaPlatnosci(null)).toBe("/zgloszenie");
  });

  it("plan konsultacji daje link do terminu, inne plany nie", () => {
    const sprawa = "6f1c2a8e-3b4d-4c5e-9f60-718293a4b5c6";
    expect(adresTerminuKonsultacji(PREMIUM_PLAN.id, sprawa, "tok_1234567890abcdef", PREMIUM_PLAN.id))
      .toBe(`/konsultacja/termin/${sprawa}?token=tok_1234567890abcdef`);
    expect(adresTerminuKonsultacji("basic", sprawa, "tok", PREMIUM_PLAN.id)).toBeNull();
    expect(adresTerminuKonsultacji(PREMIUM_PLAN.id, sprawa, null, PREMIUM_PLAN.id)).toBeNull();
  });
});
