// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DEFAULT_CATEGORY, kategoriaSprawy, krokStartowy } from "./kroki-kreatora";
import { ZGODY_POCZATKOWE, ZGODY_WYMAGANE, zgodyKompletne } from "@/lib/zgody";
import CheckoutDetails, { emailValid, missingConsents } from "@/components/form/CheckoutDetails";
import { DOMYSLNY_PAKIET, pakietStartowy } from "@/components/case/koszyk-do-kreatora";
import { BASE_PLANS } from "@/data/plans";

describe("Kreator bez blokad — twarde wymagania zakupu", () => {
  it("bez kategorii sprawa idzie jako „inne”", () => {
    expect(kategoriaSprawy(null)).toBe(DEFAULT_CATEGORY);
    expect(kategoriaSprawy("rozwod")).toBe("rozwod");
  });

  it("wejście z ?topic= otwiera pytania (krok 1), zapisany szkic wygrywa, bez tematu krok 0", () => {
    expect(krokStartowy(undefined, "rozwod", 3)).toBe(1);
    expect(krokStartowy(0, "rozwod", 3)).toBe(1);
    expect(krokStartowy(2, "rozwod", 3)).toBe(2);
    expect(krokStartowy(7, null, 3)).toBe(2);
    expect(krokStartowy(undefined, null, 3)).toBe(0);
  });

  it("wymagane zgody to tylko Regulamin, OWU i dwa oświadczenia z art. 38 pkt 13 u.p.k.; RODO opcjonalne", () => {
    expect([...ZGODY_WYMAGANE].sort()).toEqual(["owu", "regulamin", "utrataOdstapienia", "zadanieSwiadczenia"]);
    const bezRodo = { ...ZGODY_POCZATKOWE, regulamin: true, owu: true, zadanieSwiadczenia: true, utrataOdstapienia: true };
    expect(zgodyKompletne(bezRodo)).toBe(true);
    expect(missingConsents(bezRodo)).toEqual([]);
    expect(missingConsents(ZGODY_POCZATKOWE)).toHaveLength(4);
  });

  it("e-mail musi być poprawny składniowo (doręczenie wyniku i potwierdzenia)", () => {
    expect(emailValid("jan@example.pl")).toBe(true);
    expect(emailValid(" jan@example.pl ")).toBe(true);
    expect(emailValid("jan@")).toBe(false);
    expect(emailValid("")).toBe(false);
  });

  it("domyślny pakiet to najtańszy z pismem, zapisany wybór wygrywa", () => {
    const zPismem = BASE_PLANS.filter((p) => p.features.some((f) => /pismo procesowe/i.test(f)));
    const najtanszy = zPismem.reduce((a, b) => (b.price < a.price ? b : a));
    expect(DOMYSLNY_PAKIET).toBe(najtanszy.id);
    expect(pakietStartowy({})).toBe(DOMYSLNY_PAKIET);
    expect(pakietStartowy({ zapisany: "basic" })).toBe("basic");
  });

  it("ekran płatności: bez „*”, RODO oznaczone „(opcjonalnie)”, treść oświadczeń bez zmian", () => {
    const html = renderToStaticMarkup(createElement(CheckoutDetails, {
      email: "", onEmailChange: () => {}, consents: ZGODY_POCZATKOWE, onConsentChange: () => {}, showErrors: false,
    }));
    expect(html).not.toMatch(/>\s*\*\s*</);
    expect(html).toContain("(opcjonalnie)");
    expect(html).toContain("Żądam rozpoczęcia świadczenia, czyli przygotowania i dostarczenia analizy, przed upływem 14-dniowego terminu do odstąpienia od umowy.");
    expect(html).toContain("Przyjmuję do wiadomości, że po pełnym wykonaniu świadczenia, czyli udostępnieniu mi wyniku analizy, utracę prawo odstąpienia od umowy.");
    expect(html.match(/aria-required="true"/g)).toHaveLength(4);
  });
});
