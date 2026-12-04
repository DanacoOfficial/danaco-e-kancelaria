// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import { adresZgloszeniaTematu, kategoriaZAdresu, podtypZAdresu } from "./kategoria-zgloszenia";
import { topics } from "@/data/topics";

describe("kategoria kreatora z adresu", () => {
  it("przyjmuje identyfikator kategorii i nazwy tematów z odsyłaczy witryny", () => {
    expect(kategoriaZAdresu("rozwod", null)).toBe("rozwod");
    expect(kategoriaZAdresu(null, "rodzina")).toBe("rozwod");
    expect(kategoriaZAdresu(null, "spadki")).toBe("spadek");
    expect(kategoriaZAdresu(null, "pismo-sad")).toBe("pismo-sad");
    expect(kategoriaZAdresu(null, "odszkodowanie")).toBeNull();
    expect(kategoriaZAdresu(undefined, undefined)).toBeNull();
  });

  it("podtyp tylko z listy podtypów kategorii", () => {
    expect(podtypZAdresu("rozwod", "alimenty")).toBe("alimenty");
    expect(podtypZAdresu("praca", "alimenty")).toBeNull();
    expect(podtypZAdresu(null, "alimenty")).toBeNull();
  });

  it("każdy temat stron /<temat>/<miasto> prowadzi do istniejącej kategorii i podtypu", () => {
    for (const t of topics) {
      const adres = new URL(adresZgloszeniaTematu(t.slug), "https://e-kancelaria.app");
      const kategoria = kategoriaZAdresu(adres.searchParams.get("topic"), null);
      expect(kategoria, t.slug).not.toBeNull();
      const podtyp = adres.searchParams.get("podtyp");
      if (podtyp) expect(podtypZAdresu(kategoria, podtyp), t.slug).toBe(podtyp);
    }
  });
});
