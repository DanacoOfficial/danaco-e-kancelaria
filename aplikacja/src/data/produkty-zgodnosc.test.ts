import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GRUPY_PRODUKTOW } from "@/lib/produkty";
import { PRODUKTY, opisKwoty } from "../../../worker/src/lib/produkty";

const normalnie = (t: string) => t.replace(/\u00a0/g, " ");
const zrodlo = (...czesci: string[]) => normalnie(readFileSync(path.join(__dirname, "..", ...czesci), "utf8"));

const LEXARENA = zrodlo("app", "lexarena", "page.tsx");
const KANCELARIE = zrodlo("app", "dla-kancelarii", "page.tsx");
const TEASER = zrodlo("components", "landing", "Pricing.tsx");
const FAQ_CENNIK = zrodlo("data", "legal", "md", "faq-cennik.md");
const FAQ_B2B = zrodlo("data", "legal", "md", "faq-b2b-cennik.md");
const WKROTCE = zrodlo("app", "wkrotce", "page.tsx");
const RAPORT_PDF = zrodlo("lib", "lexarena-pdf.ts");

/** Katalog Workera (lib/produkty.ts) musi odpowiadać temu, co widać na stronie: nazwy, zakresy, ceny, limity. */
describe("zgodność produktów witryny i Workera", () => {
  it("te same identyfikatory i grupy w aplikacji i w Workerze", () => {
    expect(Object.keys(GRUPY_PRODUKTOW).sort()).toEqual(Object.keys(PRODUKTY).sort());
    for (const [id, grupa] of Object.entries(GRUPY_PRODUKTOW)) expect(PRODUKTY[id].grupa).toBe(grupa);
  });

  it.each(["solo", "live", "premium"])("LexArena %s: cena, cena early-access i zakres jak na stronie", (wariant) => {
    const p = PRODUKTY[`lexarena-${wariant}`];
    expect(LEXARENA).toContain(`price: "${normalnie(opisKwoty(p.cenaGr!, "pln"))}"`);
    expect(LEXARENA).toContain(`early-access: ${normalnie(opisKwoty(p.cenaWczesnaGr!, "pln"))} (−40%)`);
    expect(Math.round(p.cenaGr! * 0.6 / 100) * 100).toBe(p.cenaWczesnaGr);
    expect(LEXARENA).toContain(`name: "${p.nazwa}"`);
    for (const pozycja of p.zakres) expect(LEXARENA, pozycja).toContain(`"${pozycja}"`);
  });

  it("LexArena: limity pakietów zgodne z opisem (sesje, rundy, dni dostępu)", () => {
    expect(PRODUKTY["lexarena-solo"].lexarena).toEqual({ sesji: 1, rund: 20, dniDostepu: 90 });
    expect(PRODUKTY["lexarena-live"].lexarena?.dniDostepu).toBe(180);
    expect(PRODUKTY["lexarena-premium"].lexarena).toMatchObject({ sesji: 3, dniDostepu: 365 });
    expect(LEXARENA).toContain("Do 20 rund pytań AI-sędzia");
    expect(LEXARENA).toContain("Dostęp 90 dni");
    expect(LEXARENA).toContain("3 sesje symulacji");
  });

  it("LexArena: zakres nie obiecuje cytatów z orzecznictwa ani nagrania audio, których raport i sesja nie dostarczają", () => {
    expect(RAPORT_PDF).not.toMatch(/precedens|cytat/i);
    for (const wariant of ["solo", "live", "premium"]) {
      for (const pozycja of PRODUKTY[`lexarena-${wariant}`].zakres) {
        expect(pozycja, pozycja).not.toMatch(/cytat|precedens|nagranie audio|tonu głosu|gotowym do sądu/i);
      }
    }
    for (const tekst of [LEXARENA, WKROTCE]) {
      expect(tekst).not.toMatch(/Cytaty z Biblioteki Precedensów|cytatami z Biblioteki Precedensów|cytowanych precedensów|cytatami orzeczeń|oznaki stresu/);
    }
  });

  it.each(["starter", "professional", "enterprise"])("abonament B2B %s: opis, zakres i limit jak na stronie dla kancelarii", (wariant) => {
    const p = PRODUKTY[`b2b-${wariant}`];
    expect(KANCELARIE).toContain(`name: "${p.nazwa}"`);
    for (const pozycja of p.zakres) expect(KANCELARIE, pozycja).toContain(`"${pozycja}"`);
    const opis = KANCELARIE.match(new RegExp(`name: "${p.nazwa}",\\s+produktId: "[^"]+",\\s+desc: "([^"]+)"`))?.[1] ?? "";
    const limit = opis.match(/Do (\d+) analiz/);
    expect(p.abonament?.limitMiesieczny).toBe(limit ? Number(limit[1]) : null);
  });

  it("abonamenty B2B i Pakiet rodzinny: strona nie podaje ceny, więc kod jej nie wymyśla; waluta B2B jak w FAQ", () => {
    for (const id of ["b2b-starter", "b2b-professional", "b2b-enterprise", "pakiet-rodzinny"]) expect(PRODUKTY[id].cenaGr).toBeNull();
    expect(KANCELARIE).toContain("Wycena indywidualna");
    expect(FAQ_B2B).toContain("Subskrypcja miesięczna w EUR");
    for (const id of ["b2b-starter", "b2b-professional", "b2b-enterprise"]) expect(PRODUKTY[id].waluta).toBe("eur");
  });

  it("Pakiet rodzinny: opis ze strony głównej, bez limitu spraw", () => {
    const p = PRODUKTY["pakiet-rodzinny"];
    expect(TEASER).toContain(`name: "${p.nazwa}"`);
    expect(TEASER).toContain(`hint: "${p.zakres[0]}"`);
    expect(p.abonament?.limitMiesieczny).toBeNull();
  });

  it("analiza VIP: od 1000 zł i do 72 godzin, jak w FAQ cennika", () => {
    const p = PRODUKTY["analiza-vip"];
    expect(FAQ_CENNIK).toContain("analizę indywidualną VIP — od 1000 zł, z czasem realizacji do 72 godzin");
    expect(p.cenaGr).toBe(100_000);
    expect(p.obsluga?.terminH).toBe(72);
  });
});
