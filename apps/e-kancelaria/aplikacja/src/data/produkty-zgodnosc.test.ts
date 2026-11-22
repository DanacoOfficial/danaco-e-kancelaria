// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GRUPY_PRODUKTOW } from "@/lib/produkty";
import { PAKIETY_B2B, opisCenyPakietuB2B } from "@/data/pakiety-b2b";
import { PRODUKTY, bruttoZNetto, opisKwoty } from "../../../worker/src/lib/produkty";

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

  it.each(["solo", "live", "premium"])("LexArena %s: cena netto, cena early-access i zakres jak na stronie; kasa brutto z VAT", (wariant) => {
    const p = PRODUKTY[`lexarena-${wariant}`];
    expect(LEXARENA).toContain(`price: "${normalnie(opisKwoty(p.cenaNettoGr!, "pln"))}"`);
    expect(LEXARENA).toContain(`wcześniejszy dostęp: ${normalnie(opisKwoty(p.cenaWczesnaNettoGr!, "pln"))} netto (−40%)`);
    expect(Math.round(p.cenaNettoGr! * 0.6 / 100) * 100).toBe(p.cenaWczesnaNettoGr);
    expect(p.cenaGr).toBe(bruttoZNetto(p.cenaNettoGr!));
    expect(p.cenaWczesnaGr).toBe(bruttoZNetto(p.cenaWczesnaNettoGr!));
    expect(LEXARENA).toContain(`name: "${p.nazwa}"`);
    for (const pozycja of p.zakres) expect(LEXARENA, pozycja).toContain(`"${pozycja}"`);
  });

  it("LexArena: limity pakietów zgodne z opisem (sesje, rundy, dni dostępu)", () => {
    expect(PRODUKTY["lexarena-solo"].lexarena).toEqual({ sesji: 1, rund: 20, dniDostepu: 90 });
    expect(PRODUKTY["lexarena-live"].lexarena?.dniDostepu).toBe(180);
    expect(PRODUKTY["lexarena-premium"].lexarena).toMatchObject({ sesji: 3, dniDostepu: 365 });
    expect(LEXARENA).toContain("Do 20 rund pytań sędziego i przeciwnika");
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

  it.each(PAKIETY_B2B.map((p) => [p.id, p] as const))("pakiet kredytów B2B %s: nazwa, kredyty, cena netto w EUR i zakres jak w Workerze", (id, pakiet) => {
    const p = PRODUKTY[id];
    expect(p).toMatchObject({ grupa: "b2b", rodzaj: "jednorazowy", nazwa: pakiet.nazwa, waluta: "eur", cenaNettoGr: pakiet.nettoGr, wymagaKonta: true });
    expect(p.kredyty).toEqual({ saldo: "kredyty", ilosc: pakiet.kredyty });
    expect([...p.zakres]).toEqual(pakiet.zakres);
    expect(p.abonament).toBeUndefined();
    const kredyty = String(pakiet.kredyty).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    expect(FAQ_B2B).toContain(`${pakiet.nazwa} (${kredyty} kredytów) za ${normalnie(opisCenyPakietuB2B(pakiet))}`);
  });

  it("strona dla kancelarii i FAQ B2B: cennik kredytowy bez abonamentu, bez limitu analiz i bez obietnic funkcji, których nie ma", () => {
    expect(KANCELARIE).toContain("PAKIETY_B2B.map");
    expect(FAQ_B2B).toContain("Rozliczenie jest kredytowe, bez abonamentu");
    for (const tekst of [KANCELARIE, FAQ_B2B, zrodlo("components", "layout", "Footer.tsx"), zrodlo("components", "produkty", "OfertaDodatkowa.tsx")]) {
      expect(tekst).not.toMatch(/7-warstwow|7 warstw|[Ww]łasny model|fine-tuning|[Oo]n-premise|Wycena indywidualna|analiz miesięcznie|Nielimitowane|Subskrypcja miesięczna/);
    }
    expect(zrodlo("data", "legal", "md", "faq-b2b-diagnostyka.md")).not.toMatch(/7 warstw|siedmiu warstw/);
    expect(zrodlo("data", "legal", "md", "faq-b2b-platforma.md")).not.toMatch(/7 warstw/);
    const regulamin = zrodlo("data", "legal", "md", "regulamin.md");
    expect(regulamin).not.toMatch(/fine-tuning|On-premise|White-label|do 50 analiz|do 500 analiz|abonament B2B|abonamenty B2B/i);
    expect(regulamin).toContain("Starter (5 000 Kredytów analitycznych) — 300 € netto");
    for (const plik of ["faq-b2b-platforma.md", "faq-b2b-diagnostyka.md", "faq-b2b-paragraf.md", "faq-b2b-narzedzia.md"]) {
      expect(zrodlo("data", "legal", "md", plik), plik).not.toMatch(/Hard Controller|LexCase|LexFlow|LexQuery/);
    }
    for (const strona of [zrodlo("app", "dla-firm", "page.tsx"), LEXARENA]) {
      expect(strona).not.toMatch(/white-label|nieograniczona liczba analiz|Nielimitowane analizy/i);
    }
  });

  it("Pakiet rodzinny: strona nie podaje ceny, więc kod jej nie wymyśla", () => {
    expect(PRODUKTY["pakiet-rodzinny"].cenaGr).toBeNull();
  });

  it("Pakiet rodzinny: opis ze strony głównej, bez limitu spraw", () => {
    const p = PRODUKTY["pakiet-rodzinny"];
    expect(TEASER).toContain(`name: "${p.nazwa}"`);
    expect(TEASER).toContain(`hint: "${p.zakres[0]}"`);
    expect(p.abonament?.limitMiesieczny).toBeNull();
  });

  it("analiza VIP: stała cena 1000 zł netto i do 72 godzin, jak w FAQ cennika", () => {
    const p = PRODUKTY["analiza-vip"];
    expect(FAQ_CENNIK).toContain("analizę indywidualną VIP — za 1000 zł netto, z czasem realizacji do 72 godzin");
    expect(p.cenaNettoGr).toBe(100_000);
    expect(p.cenaGr).toBe(bruttoZNetto(100_000));
    expect(p.obsluga?.terminH).toBe(72);
  });
});
