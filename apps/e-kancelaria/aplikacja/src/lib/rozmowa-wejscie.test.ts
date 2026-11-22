// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { zrodloRozmowyDozwolone } from "./rozmowa-wejscie";

describe("zrodloRozmowyDozwolone", () => {
  it("odrzuca domenę, która tylko zaczyna się od adresu witryny", () => {
    expect(zrodloRozmowyDozwolone("https://e-kancelaria.app.obca.pl")).toBe(false);
    expect(zrodloRozmowyDozwolone("https://e-kancelaria.application.pl")).toBe(false);
  });

  it("przepuszcza witrynę z www i bez www oraz żądanie bez nagłówka Origin", () => {
    expect(zrodloRozmowyDozwolone("https://e-kancelaria.app")).toBe(true);
    expect(zrodloRozmowyDozwolone("https://www.e-kancelaria.app")).toBe(true);
    expect(zrodloRozmowyDozwolone(null)).toBe(true);
  });
});
