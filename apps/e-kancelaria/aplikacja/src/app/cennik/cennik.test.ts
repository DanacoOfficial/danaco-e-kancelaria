// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BASE_PLANS, PREMIUM_PLAN } from "@/data/plans";
import { pricingFaq } from "./faq-cennika";
import { faqCennikaSchema, katalogOfertCennika } from "./dane-strukturalne";
import { wierszePorownania } from "./porownanie";

const zrodlo = (plik: string) => readFileSync(join(__dirname, plik), "utf8");

describe("FAQ cennika: odpowiedzi w HTML i dane strukturalne", () => {
  const page = zrodlo("page.tsx");

  it("odpowiedzi są zawsze w DOM, a zamknięte ukryte atrybutem hidden", () => {
    expect(page).toContain("hidden={!isOpen}");
    expect(page).not.toContain("AnimatePresence");
    expect(page).toContain("{item.a}");
  });

  it("przycisk ma aria-expanded i aria-controls wskazujący id odpowiedzi", () => {
    expect(page).toContain("aria-expanded={isOpen}");
    expect(page).toContain("aria-controls={idOdpowiedzi}");
    expect(page).toContain("id={idOdpowiedzi}");
  });

  it("JSON-LD FAQPage ma tyle pytań co lista widoczna na stronie", () => {
    const schema = faqCennikaSchema();
    expect(schema["@type"]).toBe("FAQPage");
    expect(schema.mainEntity).toHaveLength(pricingFaq.length);
    expect(schema.mainEntity.map((q) => q.name)).toEqual(pricingFaq.map((f) => f.q));
    expect(page).toContain('from "./faq-cennika"');
    expect(zrodlo("layout.tsx")).toContain("faqCennikaSchema()");
  });

  it("OfferCatalog ma Offer dla każdego pakietu z BASE_PLANS, cena netto w PLN i bez priceValidUntil", () => {
    const katalog = katalogOfertCennika();
    expect(katalog["@type"]).toBe("OfferCatalog");
    const oferty = katalog.itemListElement;
    for (const p of [...BASE_PLANS, PREMIUM_PLAN]) {
      const o = oferty.find((x) => x.name === p.name);
      expect(o, p.id).toBeDefined();
      expect(o!["@type"]).toBe("Offer");
      expect(o!.price).toBe(String(p.price));
      expect(o!.priceCurrency).toBe("PLN");
      expect(o!.priceSpecification.valueAddedTaxIncluded).toBe(false);
    }
    expect(JSON.stringify(katalog)).not.toContain("priceValidUntil");
    expect(zrodlo("layout.tsx")).toContain("katalogOfertCennika()");
  });

  it("tytuł nie zawiera roku", () => {
    expect(zrodlo("layout.tsx")).not.toMatch(/Cennik 20\d\d/);
  });
});

describe("tabela porównawcza budowana z plans.ts", () => {
  it("ma kolumnę wartości dla każdego pakietu i wiersz przebiegów analizy zgodny z Lex Boost", () => {
    const wiersze = wierszePorownania();
    const przebiegi = wiersze.find((w) => w.cecha === "Przebiegi analizy")!;
    expect(Object.keys(przebiegi.wartosci)).toEqual(BASE_PLANS.map((p) => p.id));
    expect(przebiegi.wartosci.pro).toBe("drugi przebieg w pakiecie");
    expect(przebiegi.wartosci.basic).toBe("dodatek Lex Boost");
    expect(przebiegi.wartosci.enterprise).toBe("dodatek Lex Boost+");
  });

  it("pakiet z pismem ma pismo, a podstawowy go nie ma", () => {
    const pismo = wierszePorownania().find((w) => /Gotowe pismo procesowe/.test(w.cecha))!;
    expect(pismo.wartosci.pro).toBe(true);
    expect(pismo.wartosci["pakiet-sprawy"]).toBe(true);
    expect(pismo.wartosci.basic).toBe(false);
  });

  it("strona nie zawiera usuniętych opinii z deklarowanymi wynikami spraw", () => {
    expect(zrodlo("page.tsx")).not.toMatch(/oddalił powództwo|Kosztowało/);
  });

  it("pierwsza kolumna tabeli jest przyklejona, bez sztywnej wysokości kontenera", () => {
    const page = zrodlo("page.tsx");
    expect(page).toContain("sticky left-0");
    expect(page).not.toContain("maxHeight");
  });
});
