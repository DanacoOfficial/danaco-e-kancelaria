// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { PYTANIA } from "./pytania";
import { METODY_PLATNOSCI_ZDANIE } from "@/data/metody-platnosci";

describe("FAQ zgłoszenia", () => {
  it("odpowiedź o płatności zawiera metody z METODY_PLATNOSCI_ZDANIE (Klarna, Revolut Pay)", () => {
    const o = PYTANIA.find((p) => p.pytanie === "Jak mogę zapłacić?")?.odpowiedz ?? "";
    expect(o).toContain(METODY_PLATNOSCI_ZDANIE);
    expect(o).toMatch(/Klarna/);
    expect(o).toMatch(/Revolut Pay/);
  });

  it("„co otrzymam” nie obiecuje orzecznictwa i strategii w każdym pakiecie", () => {
    const o = PYTANIA.find((p) => p.pytanie === "Co dostaję w wyniku?")?.odpowiedz ?? "";
    expect(o).toMatch(/zależy od pakietu/);
    expect(o).toMatch(/Cennik/);
    expect(o).not.toMatch(/z podstawami prawnymi i orzecznictwem/);
  });
});
