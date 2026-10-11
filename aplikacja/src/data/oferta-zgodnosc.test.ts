import { describe, it, expect } from "vitest";
import { BASE_PLANS, PREMIUM_PLAN, ADDONS, PRODUKTY_DOKUPIENIA, CECHA_PRIORYTETU } from "./plans";
import {
  GRANICA_SESJI_Z_KWOTA_NETTO_S as GRANICA_WITRYNY,
  kwotaBruttoZamowienia, kwotaOplaconaZgodna as kwotaOplaconaWitryny, kwotaZamowienia as kwotaWitryny, nazwaZamowienia as nazwaWitryny,
} from "@/lib/pricing";
import {
  CENY_PAKIETOW, CENY_DODATKOW, DODATKI_PAKIETU, CENY_DOKUPIEN, PLANY_DOZWOLONE, DODATKI_DOZWOLONE,
  PAKIETY_PRIORYTETOWE, kwotaZamowienia as kwotaWorkera, dodatkiDoDokupienia, dozwoloneDodatki,
  dodatkiZMetadanych, produktDokupienia, planDozwolony, NAZWY_POZYCJI, nazwaZamowienia as nazwaWorkera,
  kwotaOplaconaZgodna as kwotaOplaconaWorkera, GRANICA_SESJI_Z_KWOTA_NETTO_S as GRANICA_WORKERA,
} from "../../../worker/src/lib/oferta";
import { bruttoZNetto as bruttoWorkera } from "../../../worker/src/lib/produkty";

/** Katalog Workera (lib/oferta.ts) musi być tym samym cennikiem co witryna (data/plans.ts). */
describe("zgodność cennika witryny i Workera", () => {
  const pakiety = [...BASE_PLANS, PREMIUM_PLAN];

  it("te same pakiety i ceny", () => {
    expect(Object.fromEntries(pakiety.map((p) => [p.id, p.price]))).toEqual(CENY_PAKIETOW);
    expect([...PLANY_DOZWOLONE].sort()).toEqual(pakiety.map((p) => p.id).sort());
  });

  it("te same dodatki, ceny i dostępność", () => {
    expect(Object.fromEntries(ADDONS.map((a) => [a.id, a.price]))).toEqual(CENY_DODATKOW);
    expect([...DODATKI_DOZWOLONE].sort()).toEqual(ADDONS.map((a) => a.id).sort());
    expect(Object.fromEntries(pakiety.map((p) => [p.id, p.addonsAllowed]))).toEqual(DODATKI_PAKIETU);
  });

  it("te same produkty dokupione", () => {
    expect(Object.fromEntries(PRODUKTY_DOKUPIENIA.map((p) => [p.id, p.price]))).toEqual(CENY_DOKUPIEN);
  });

  it("ta sama kwota każdego zamówienia z kreatora", () => {
    for (const p of pakiety) {
      const warianty: string[][] = [[], ...p.addonsAllowed.map((a) => [a]), p.addonsAllowed];
      for (const d of warianty) expect(kwotaWorkera(p.id, d)).toBe(kwotaWitryny(p.id, d));
    }
  });

  it("ta sama kwota brutto do zapłaty (cena netto + VAT 23%) w kasie witryny i w webhooku Workera", () => {
    expect(kwotaBruttoZamowienia("basic")).toBe(18_327);
    for (const p of pakiety) {
      const warianty: string[][] = [[], ...p.addonsAllowed.map((a) => [a]), p.addonsAllowed];
      for (const d of warianty) {
        const netto = kwotaWitryny(p.id, d)!;
        const brutto = kwotaBruttoZamowienia(p.id, d)!;
        expect(brutto).toBe(bruttoWorkera(netto));
        expect(kwotaOplaconaWorkera(brutto, kwotaWorkera(p.id, d))).toBe(true);
        expect(kwotaOplaconaWitryny(brutto, p.id, d)).toBe(true);
        expect(kwotaOplaconaWitryny(brutto + 1, p.id, d)).toBe(false);
        // Dawna kwota netto: wyłącznie dla sesji utworzonych do granicy wydania (jedna granica w obu katalogach).
        expect(kwotaOplaconaWitryny(netto, p.id, d)).toBe(false);
        expect(kwotaOplaconaWitryny(netto, p.id, d, GRANICA_WITRYNY)).toBe(true);
        expect(kwotaOplaconaWitryny(netto, p.id, d, GRANICA_WITRYNY + 1)).toBe(false);
        expect(kwotaOplaconaWorkera(netto, kwotaWorkera(p.id, d))).toBe(false);
        expect(kwotaOplaconaWorkera(netto, kwotaWorkera(p.id, d), GRANICA_WORKERA)).toBe(true);
        expect(kwotaOplaconaWorkera(netto, kwotaWorkera(p.id, d), GRANICA_WORKERA + 1)).toBe(false);
      }
    }
    expect(GRANICA_WITRYNY).toBe(GRANICA_WORKERA);
    for (const p of PRODUKTY_DOKUPIENIA) expect(kwotaBruttoZamowienia(p.id)).toBe(bruttoWorkera(p.price * 100));
  });

  it("ta sama nazwa zamówienia w kreatorze, kasie Stripe i e-mailu potwierdzenia", () => {
    for (const p of [...pakiety, ...PRODUKTY_DOKUPIENIA, ...ADDONS]) expect(NAZWY_POZYCJI[p.id]).toBe(p.name);
    for (const p of pakiety) {
      const warianty: string[][] = [[], ...p.addonsAllowed.map((a) => [a]), p.addonsAllowed];
      for (const d of warianty) expect(nazwaWorkera(p.id, d)).toBe(nazwaWitryny(p.id, d));
    }
    for (const p of PRODUKTY_DOKUPIENIA) expect(nazwaWorkera(p.id)).toBe(nazwaWitryny(p.id));
  });

  it("priorytet w kolejce ma Pakiet Sprawy i konsultacja (zawiera Pakiet Sprawy), bez obietnicy czasu", () => {
    expect([...PAKIETY_PRIORYTETOWE].sort()).toEqual(["konsultacja-ekspercka", "pakiet-sprawy"]);
    expect(BASE_PLANS.find((p) => p.id === "pakiet-sprawy")?.features).toContain(CECHA_PRIORYTETU);
    expect(CECHA_PRIORYTETU).not.toMatch(/minut/);
  });
});

describe("Worker — dodatki i dokupienia", () => {
  it("dodatki z przeglądarki ograniczone do dozwolonych dla pakietu", () => {
    expect(dozwoloneDodatki("basic", ["lex-boost-plus", "lex-boost", "lex-boost"])).toEqual(["lex-boost"]);
    expect(dozwoloneDodatki("enterprise", "lex-boost")).toEqual([]);
  });

  it("metadane Stripe: tylko znane dodatki", () => {
    expect(dodatkiZMetadanych("lex-boost, vip ,lex-boost-plus")).toEqual(["lex-boost", "lex-boost-plus"]);
    expect(dodatkiZMetadanych(undefined)).toEqual([]);
  });

  it("dokupienie po wyniku: niekupione dodatki pakietu, Lex Boost+ zawiera Lex Boost", () => {
    expect(dodatkiDoDokupienia("pro", [])).toEqual(["lex-boost", "lex-boost-plus"]);
    expect(dodatkiDoDokupienia("pro", ["lex-boost"])).toEqual(["lex-boost-plus"]);
    expect(dodatkiDoDokupienia("pro", ["lex-boost-plus"])).toEqual([]);
    expect(dodatkiDoDokupienia("konsultacja-ekspercka", [])).toEqual([]);
  });

  it("produkt dokupienia nie jest pakietem kreatora", () => {
    expect(produktDokupienia("rozbudowa-analizy")).toBe(true);
    expect(planDozwolony("rozbudowa-analizy")).toBe(false);
  });
});
