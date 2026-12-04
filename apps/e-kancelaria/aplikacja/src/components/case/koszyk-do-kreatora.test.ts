// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ADDONS, BASE_PLANS } from "@/data/plans";
import { PARAMETR_KOSZYKA, adresKreatoraZKoszyka, koszykStartowy, pakietStartowy } from "./koszyk-do-kreatora";

const zrodlo = (plik: string) => readFileSync(path.resolve(process.cwd(), "src", plik), "utf8");

describe("przejście z „Twojego Case” do kreatora", () => {
  it("adres niesie znacznik przejścia, różny dla kolejnych kliknięć", () => {
    expect(adresKreatoraZKoszyka("a1")).toBe(`/zgloszenie?${PARAMETR_KOSZYKA}=a1`);
    expect(adresKreatoraZKoszyka("a1")).not.toBe(adresKreatoraZKoszyka("a2"));
  });

  it("czat i szuflada sprawy kierują do kreatora przez adresKreatoraZKoszyka, nie pod gołe /zgloszenie", () => {
    for (const plik of ["components/ui/ChatWidget.tsx", "components/case/CaseDrawer.tsx"]) {
      const kod = zrodlo(plik);
      expect(kod, plik).toContain("router.push(adresKreatoraZKoszyka())");
      expect(kod, plik).not.toMatch(/router\.push\("\/zgloszenie/);
    }
  });

  it("kreator czyta znacznik tym samym parametrem i przejmuje pakiet, dodatki, e-mail i pliki", () => {
    const kod = zrodlo("app/zgloszenie/Kreator.tsx");
    expect(kod).toContain("searchParams?.get(PARAMETR_KOSZYKA)");
    expect(kod).toContain("caseDraft.plan.id");
    expect(kod).toContain("caseDraft.selectedAddons");
    expect(kod).toContain("caseDraft.files");
    expect(kod).toContain("caseDraft.email");
  });
});

describe("pakietStartowy", () => {
  it("„Twój Case” ma pierwszeństwo przed adresem i zapisem sesji", () => {
    expect(pakietStartowy({ koszyk: "basic", adres: "enterprise", zapisany: "pro" })).toBe("basic");
  });

  it("jawne ?pakiet= z cennika wygrywa z pakietem zapisanym w sesji", () => {
    expect(pakietStartowy({ adres: "basic", zapisany: "pakiet-sprawy" })).toBe("basic");
  });

  it("stary odsyłacz ?pakiet=demo trafia na najtańszy pakiet", () => {
    expect(pakietStartowy({ adres: "demo" })).toBe("basic");
  });

  it("nieznane identyfikatory przechodzą do zapisu sesji, a potem do pakietu domyślnego", () => {
    expect(pakietStartowy({ koszyk: "x", adres: "y", zapisany: "standard" })).toBe("standard");
    expect(pakietStartowy({})).toBe("pro");
  });
});

describe("koszykStartowy", () => {
  it("liczy kwotę pakietu z dozwolonym dodatkiem", () => {
    const pro = BASE_PLANS.find((p) => p.id === "pro")!;
    const dodatki = ["lex-boost-plus"];
    const koszyk = koszykStartowy("pro", dodatki);
    const suma = pro.price + dodatki.reduce((s, id) => s + ADDONS.find((a) => a.id === id)!.price, 0);
    expect(koszyk).toEqual({ planId: "pro", addons: dodatki, totalZl: suma, totalAmount: suma * 100 });
  });

  it("Lex Boost obok Lex Boost+ odpada — zakres jest zawarty w Lex Boost+ (ARCH-02)", () => {
    const koszyk = koszykStartowy("pro", ["lex-boost", "lex-boost-plus"]);
    expect(koszyk.addons).toEqual(["lex-boost-plus"]);
    expect(koszyk.totalZl).toBe(399 + 199);
  });

  it("pomija dodatki niedozwolone w pakiecie, nieznane i powtórzone", () => {
    const basic = BASE_PLANS.find((p) => p.id === "basic")!;
    const niedozwolony = ADDONS.find((a) => !basic.addonsAllowed.includes(a.id))!;
    const koszyk = koszykStartowy("basic", [niedozwolony.id, "nieznany", ...basic.addonsAllowed, ...basic.addonsAllowed]);
    expect(koszyk.addons).toEqual(basic.addonsAllowed);
  });
});
