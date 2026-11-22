// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { kontekstArtykulu, przepisyWSprawach } from "./przepisy-kontekst";
import { AKTY_PRZEPISOW, adresArtykulu, czyArtykulIndeksowany } from "./przepisy";

describe("kontekstArtykulu", () => {
  it("łączy opisy bez powtórzeń i wskazuje sprawy", () => {
    const k = kontekstArtykulu("kodeks-postepowania-cywilnego", "505");
    expect(k.opisy).toEqual(["sprzeciw od nakazu zapłaty w postępowaniu upominawczym"]);
    expect(k.tematy.map((t) => t.slug)).toContain("nakaz-zaplaty");
    expect(k.powiazane.every((p) => czyArtykulIndeksowany(p.akt, p.numer))).toBe(true);
  });

  it("bloki linków prowadzą wyłącznie do artykułów z listy jawnej", () => {
    const wszystkie = przepisyWSprawach().flatMap((g) => g.przepisy);
    expect(wszystkie.length).toBeGreaterThanOrEqual(15);
    expect(wszystkie.every((p) => czyArtykulIndeksowany(p.akt, p.numer))).toBe(true);
  });

  it("artykuł z indeksem górnym ma adres z myślnikiem", () => {
    expect(adresArtykulu("kodeks-postepowania-cywilnego", "480(2)")).toBe("/przepisy/kodeks-postepowania-cywilnego/art-480-2");
    expect(AKTY_PRZEPISOW.flatMap((a) => a.artykuly)).not.toContain("480");
  });
});
