// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { cities } from "@/data/cities";
import { topics } from "@/data/topics";
import { kartaSadu, odpowiedzOSadzie, rolaWydzialu, sadyTematu } from "./sady-tematu";

describe("rolaWydzialu", () => {
  it("rozpoznaje wydziały według nazwy", () => {
    expect(rolaWydzialu("Wydział Rodzinny i Nieletnich")).toBe("rodzinny");
    expect(rolaWydzialu("Wydział Cywilny Rodzinny")).toBe("rodzinny");
    expect(rolaWydzialu("Wydział Cywilny Rodzinny Odwoławczy")).toBe("rodzinny-odwolawczy");
    expect(rolaWydzialu("Wydział Cywilny Odwoławczy")).toBe("odwolawczy");
    expect(rolaWydzialu("Wydział Pracy i Ubezpieczeń Społecznych")).toBe("pracy");
    expect(rolaWydzialu("Wydział Pracy")).toBe("pracy");
    expect(rolaWydzialu("Wydział Cywilny")).toBe("cywilny");
    expect(rolaWydzialu("Wydział Cywilny Wykonawczy")).toBeNull();
    expect(rolaWydzialu("Wydział Ksiąg Wieczystych")).toBeNull();
  });
});

describe("sadyTematu", () => {
  it("daje sekcję dla każdej pary temat×miasto", () => {
    for (const t of topics) {
      for (const c of cities) {
        const s = sadyTematu(t.slug, c.slug, c.nameLocative);
        expect(s, `${t.slug}/${c.slug}`).not.toBeNull();
        expect(s!.sady.length).toBeGreaterThan(0);
        expect(s!.naglowek).toContain(c.nameLocative);
        expect(odpowiedzOSadzie(s!)).toMatch(/\.$/);
      }
    }
  });

  it("rozwód kieruje do sądu okręgowego, alimenty do rejonowego z wydziałem rodzinnym", () => {
    const rozwod = sadyTematu("rozwod", "wroclaw", "we Wrocławiu")!;
    expect(rozwod.sady.every((s) => s.nazwa.startsWith("Sąd Okręgowy"))).toBe(true);
    expect(rozwod.sady[0].wydzialy.join(" ")).toContain("Rodzinny");
    expect(rozwod.odwolanie).toContain("Sąd Apelacyjny");
    const alimenty = sadyTematu("alimenty", "torun", "w Toruniu")!;
    expect(alimenty.sady[0].nazwa).toBe("Sąd Rejonowy w Toruniu");
    expect(alimenty.sady[0].wydzialy.join(" ")).toContain("Rodzinny");
  });

  it("sprawy pracownicze pokazują tylko sądy z wydziałem pracy", () => {
    const praca = sadyTematu("prawo-pracy", "wroclaw", "we Wrocławiu")!;
    expect(praca.sady.length).toBeGreaterThan(0);
    expect(praca.sady.every((s) => s.wydzialy.some((w) => w.includes("Pracy")))).toBe(true);
  });

  it("windykacja pokazuje liczbę kancelarii komorniczych", () => {
    const w = sadyTematu("windykacja", "bydgoszcz", "w Bydgoszczy")!;
    expect(w.komornicy).toBe(true);
    expect(w.sady[0].komornicy).toBeGreaterThan(0);
  });

  it("karta sądu rozdziela ulicę i kod pocztowy", () => {
    const k = kartaSadu(sadyTematu("alimenty", "torun", "w Toruniu")!);
    expect(k.postalCode).toMatch(/^\d{2}-\d{3} /);
    expect(k.address).not.toMatch(/\d{2}-\d{3}/);
  });
});
