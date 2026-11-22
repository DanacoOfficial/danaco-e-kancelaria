// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { czyPoprawnyEmail, WZORZEC_EMAIL } from "./email-zamowienia";

describe("walidacja e-maila zamówienia produktu", () => {
  it("przyjmuje zwykłe adresy", () => {
    expect(czyPoprawnyEmail("jan.kowalski@example.pl")).toBe(true);
    expect(czyPoprawnyEmail("a+b@sub.domena.com")).toBe(true);
  });

  it("odrzuca adresy bez domeny, ze spacją i zbyt długie (samo „@” już nie wystarcza)", () => {
    for (const zly of ["", "@", "a@", "a@b", "a@b.", "a b@c.pl", "a@b.c", "a@@b.pl", `${"x".repeat(250)}@b.pl`]) {
      expect(czyPoprawnyEmail(zly), zly).toBe(false);
    }
  });

  it("kreator zgłoszenia sprawdza e-mail tą samą funkcją (ekran płatności, CheckoutDetails)", () => {
    const kasa = readFileSync(join(process.cwd(), "src/components/form/CheckoutDetails.tsx"), "utf8");
    expect(kasa).toContain('import { czyPoprawnyEmail } from "@/components/produkty/email-zamowienia"');
    expect(WZORZEC_EMAIL.test("jan@example.pl")).toBe(true);
  });

  it("formularz zamówienia korzysta z tej funkcji, a podczas ładowania oferty pokazuje nieaktywny przycisk", () => {
    const zrodlo = readFileSync(join(process.cwd(), "src/components/produkty/ZamowProdukt.tsx"), "utf8");
    expect(zrodlo).toContain("czyPoprawnyEmail(email.trim())");
    expect(zrodlo).not.toContain('email.includes("@")');
    expect(zrodlo).toMatch(/oferta === undefined[\s\S]{0,200}disabled/);
  });
});
