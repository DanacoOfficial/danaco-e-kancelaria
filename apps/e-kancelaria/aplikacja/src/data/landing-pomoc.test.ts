// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import { CENA_PISMA, POMOC_PORADNIKA, POMOC_TEMATU_MIEJSKIEGO, POMOC_WSPOLNE, POMOC_WZORY, STRONY_POMOCY, adresKreatoraPomocy, stronaPomocy } from "./landing-pomoc";
import { WZORY, wzorPoSlugu } from "./tresci";
import { NAJTANSZY_PAKIET, NAJTANSZY_PAKIET_Z_PISMEM } from "./plans";
import { PORADY } from "./porady";
import { topics } from "./topics";
import { kategoriaZAdresu, podtypZAdresu } from "@/lib/kategoria-zgloszenia";
import { segmentMapy } from "@/lib/mapa-witryny";

const ADRESY_Z_MATERIALOW = [
  "nakaz-zaplaty", "wezwanie-parking", "rozwod", "alimenty", "spadek", "wypowiedzenie-praca",
  "windykacja-komornik", "pismo-procesowe", "umowa", "konsument", "najem",
];

describe("wzory pism a strony /pomoc/<temat>", () => {
  it("panel „Instrukcja i wzór” prowadzi do istniejącego wzoru, a strona wzoru odsyła do istniejącej strony tematu", () => {
    for (const [temat, wzor] of Object.entries(POMOC_WZORY)) {
      expect(stronaPomocy(temat), temat).toBeDefined();
      expect(wzorPoSlugu(wzor), wzor).toBeDefined();
    }
    for (const w of WZORY) expect(stronaPomocy(w.pomoc), `${w.slug} → /pomoc/${w.pomoc}`).toBeDefined();
  });

  it("kreator rozpoznaje temat i podtyp każdego wzoru", () => {
    for (const w of WZORY) {
      const q = new URL(adresKreatoraPomocy(w.topic, w.podtyp), "https://e-kancelaria.app").searchParams;
      const kategoria = kategoriaZAdresu(q.get("topic"));
      expect(kategoria, w.slug).toBe(w.topic);
      expect(podtypZAdresu(kategoria, q.get("podtyp")), w.slug).toBe(w.podtyp);
    }
  });

  it("nowy poradnik spadkowy jest powiązany ze stroną tematu „spadek” i wymieniony w jej danych", () => {
    expect(POMOC_PORADNIKA["spadek-krok-po-kroku"]).toBe("spadek");
    expect(stronaPomocy("spadek")?.poradnik).toBe("spadek-krok-po-kroku");
  });
});

describe("strony /pomoc/<temat>", () => {
  it("obejmują wszystkie adresy z kampanii, kalendarza i specyfikacji marketingu, bez powtórzeń", () => {
    const slugi = STRONY_POMOCY.map((s) => s.slug);
    expect(new Set(slugi).size).toBe(slugi.length);
    expect([...slugi].sort()).toEqual([...ADRESY_Z_MATERIALOW].sort());
  });

  it.each(STRONY_POMOCY.map((s) => [s.slug, s] as const))("%s: kreator rozpoznaje temat i podtyp", (_, s) => {
    const cele = [{ topic: s.topic, podtyp: s.podtyp }, ...(s.ctaDodatkowe ? [s.ctaDodatkowe] : [])];
    for (const c of cele) {
      const q = new URL(adresKreatoraPomocy(c.topic, c.podtyp), "https://e-kancelaria.app").searchParams;
      const kategoria = kategoriaZAdresu(q.get("topic"));
      expect(kategoria).toBe(c.topic);
      expect(podtypZAdresu(kategoria, q.get("podtyp"))).toBe(c.podtyp);
    }
  });

  it.each(STRONY_POMOCY.map((s) => [s.slug, s] as const))("%s: kompletne teksty i limity metadanych", (_, s) => {
    expect(s.title.length).toBeLessThanOrEqual(60);
    expect(s.meta.length).toBeGreaterThanOrEqual(110);
    expect(s.meta.length).toBeLessThanOrEqual(155);
    expect(s.nazwa && s.opis && s.h1 && s.lead).toBeTruthy();
    expect(s.nazwa.length).toBeLessThanOrEqual(30);
    expect(s.dla.length).toBe(3);
    expect(s.dostajesz.length).toBe(4);
    expect(s.faq.length).toBeGreaterThanOrEqual(3);
    for (const [pytanie, odpowiedz] of s.faq) expect(pytanie.endsWith("?") && odpowiedz.length > 20).toBe(true);
  });

  it("odsyłacze do poradników i ze stron miejskich prowadzą do istniejących stron", () => {
    for (const s of STRONY_POMOCY) {
      if (s.poradnik) expect(PORADY.some((p) => p.slug === s.poradnik), s.slug).toBe(true);
    }
    for (const [poradnik, slug] of Object.entries(POMOC_PORADNIKA)) {
      expect(PORADY.some((p) => p.slug === poradnik), poradnik).toBe(true);
      expect(stronaPomocy(slug), slug).toBeDefined();
    }
    for (const [temat, slug] of Object.entries(POMOC_TEMATU_MIEJSKIEGO)) {
      expect(topics.some((t) => t.slug === temat), temat).toBe(true);
      expect(stronaPomocy(slug), slug).toBeDefined();
    }
  });

  it("tytuły, nagłówki i opisy nie powtarzają poradników ani siebie nawzajem", () => {
    const tytulyPorad = new Set(PORADY.map((p) => p.tytul.toLowerCase()));
    for (const s of STRONY_POMOCY) {
      expect(tytulyPorad.has(s.title.toLowerCase()), s.slug).toBe(false);
      expect(tytulyPorad.has(s.h1.toLowerCase()), s.slug).toBe(false);
    }
    for (const pole of ["title", "meta", "h1", "nazwa"] as const) {
      const wartosci = STRONY_POMOCY.map((s) => s[pole]);
      expect(new Set(wartosci).size, pole).toBe(wartosci.length);
    }
  });

  it("ramka „Termin” tylko przy rzeczywistym terminie", () => {
    const bezTerminu = STRONY_POMOCY.filter((s) => !s.termin).map((s) => s.slug).sort();
    expect(bezTerminu).toEqual(["alimenty", "rozwod", "umowa"]);
  });

  it("ceny netto z cennika: sama kwota (dopisek „cena netto” daje strona), VAT i brutto przed zamówieniem", () => {
    expect(POMOC_WSPOLNE.cena).toBe(`Analiza od ${NAJTANSZY_PAKIET.price} zł`);
    expect(CENA_PISMA).toBe(NAJTANSZY_PAKIET_Z_PISMEM.price);
    expect(POMOC_WSPOLNE.zakres).toContain("cenę netto, kwotę VAT i cenę brutto");
    expect(JSON.stringify(POMOC_WSPOLNE)).not.toMatch(/\+ ?VAT|brutto \d/);
  });

  it("strony są w mapie witryny", async () => {
    const adresy = new Set((await segmentMapy(6)).map((w) => w.url));
    expect(adresy.has("https://e-kancelaria.app/pomoc")).toBe(true);
    for (const s of STRONY_POMOCY) expect(adresy.has(`https://e-kancelaria.app/pomoc/${s.slug}`), s.slug).toBe(true);
  });
});
