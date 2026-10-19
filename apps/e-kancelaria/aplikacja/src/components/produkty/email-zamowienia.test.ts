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

  it("używa wzorca z kreatora zgłoszenia", () => {
    const kreator = readFileSync(join(process.cwd(), "src/app/zgloszenie/Kreator.tsx"), "utf8");
    expect(kreator).toContain(WZORZEC_EMAIL.toString());
  });

  it("formularz zamówienia korzysta z tej funkcji, a podczas ładowania oferty pokazuje nieaktywny przycisk", () => {
    const zrodlo = readFileSync(join(process.cwd(), "src/components/produkty/ZamowProdukt.tsx"), "utf8");
    expect(zrodlo).toContain("czyPoprawnyEmail(email.trim())");
    expect(zrodlo).not.toContain('email.includes("@")');
    expect(zrodlo).toMatch(/oferta === undefined[\s\S]{0,200}disabled/);
  });
});
