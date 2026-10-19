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
