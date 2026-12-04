// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { METODY_PLATNOSCI_PASEK, METODY_PLATNOSCI_ZDANIE, opisMetodPlatnosci } from "./metody-platnosci";

const KORZEN = path.join(__dirname, "..");
// Regulamin (md i jego kopia w content.ts) zmienia się wyłącznie procedurą z § 16 i podniesieniem
// wersji w wersje.ts, więc zawiera jeszcze starą listę; reszta treści musi być zgodna z kasą.
const DOZWOLONE_Z_MOBILEPAY = new Set(["data/legal/md/regulamin.md", "data/legal/content.ts", "data/metody-platnosci.ts"]);

function pliki(katalog: string): string[] {
  return readdirSync(katalog).flatMap((nazwa) => {
    const pelna = path.join(katalog, nazwa);
    if (statSync(pelna).isDirectory()) return pliki(pelna);
    return /\.(ts|tsx|md|json)$/.test(nazwa) && !/\.test\.(ts|tsx)$/.test(nazwa) ? [pelna] : [];
  });
}

describe("Metody płatności w tekstach witryny (ZAKUP-POCZTA-11)", () => {
  it("lista zawiera metody z kasy (karta, BLIK, Klarna, Revolut Pay, Link, portfele kart)", () => {
    for (const metoda of ["BLIK", "Klarna", "Revolut Pay", "Link", "Google Pay", "Apple Pay"]) {
      expect(METODY_PLATNOSCI_PASEK).toContain(metoda);
      expect(METODY_PLATNOSCI_ZDANIE).toContain(metoda);
    }
    expect(METODY_PLATNOSCI_ZDANIE).toContain("Visa, Mastercard");
  });

  it("MobilePay nie działa dla PLN i nie jest obiecywany", () => {
    expect(METODY_PLATNOSCI_PASEK + METODY_PLATNOSCI_ZDANIE).not.toMatch(/mobilepay/i);
  });

  it("wersja z wielkiej litery różni się tylko pierwszą literą", () => {
    expect(opisMetodPlatnosci(true).slice(1)).toBe(METODY_PLATNOSCI_ZDANIE.slice(1));
    expect(opisMetodPlatnosci(true).charAt(0)).toBe("K");
    expect(opisMetodPlatnosci()).toBe(METODY_PLATNOSCI_ZDANIE);
  });

  it("żaden tekst witryny poza regulaminem nie wymienia MobilePay", () => {
    const winni = pliki(KORZEN)
      .filter((p) => /mobilepay/i.test(readFileSync(p, "utf8")))
      .map((p) => path.relative(KORZEN, p))
      .filter((p) => !DOZWOLONE_Z_MOBILEPAY.has(p));
    expect(winni).toEqual([]);
  });

  it("kopia dokumentów w content.ts nie wymienia MobilePay poza regulaminem", () => {
    const wMd = (readFileSync(path.join(KORZEN, "data/legal/md/regulamin.md"), "utf8").match(/mobilepay/gi) ?? []).length;
    const wKopii = (readFileSync(path.join(KORZEN, "data/legal/content.ts"), "utf8").match(/mobilepay/gi) ?? []).length;
    expect(wKopii).toBe(wMd);
  });

  it("kasa nie podaje jawnej listy metod płatności (Stripe dobiera je z ustawień konta)", () => {
    const trasa = readFileSync(path.join(KORZEN, "app/api/stripe/checkout/route.ts"), "utf8");
    expect(trasa.replace(/\/\/.*$/gm, "")).not.toMatch(/payment_method_types/);
  });
});
