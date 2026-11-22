// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import type { JednostkaSkrot } from "@/lib/instytucje";
import { liczbaKomornikow, sadyMiasta, wybierzKomornikow } from "./jednostki-miasta";

const j = (id: number, nazwa: string, miejscowosc = "Kraków", szczebel: string | null = null) =>
  ({ id, nazwa, miejscowosc, szczebel, rodzaj: "sad" }) as unknown as JednostkaSkrot;

describe("jednostki miasta na stronie miasto×temat", () => {
  it("sądy tylko z miasta, od apelacyjnego do rejonowych", () => {
    const s = sadyMiasta([j(3, "Sąd Rejonowy dla Krakowa-Podgórza", "Kraków", "rejonowy"), j(1, "Sąd Apelacyjny w Krakowie", "Kraków", "apelacyjny"),
      j(2, "Sąd Okręgowy w Krakowie", "Kraków", "okregowy"), j(9, "Sąd Rejonowy w Wieliczce", "Wieliczka", "rejonowy")], "Kraków");
    expect(s.map((x) => x.id)).toEqual([1, 2, 3]);
  });

  it("komornicy: 12 dla tematów egzekucji, 6 dla pozostałych; różne okna dla tematów", () => {
    const wszyscy = Array.from({ length: 72 }, (_, i) => j(i + 1, `Komornik ${String(i + 1).padStart(2, "0")}`));
    expect(liczbaKomornikow("windykacja")).toBe(12);
    expect(liczbaKomornikow("rozwod")).toBe(6);
    const rozwod = wybierzKomornikow(wszyscy, "rozwod", 0).map((x) => x.id);
    const spadki = wybierzKomornikow(wszyscy, "spadki", 5).map((x) => x.id);
    expect(rozwod).toHaveLength(6);
    expect(rozwod.filter((id) => spadki.includes(id))).toEqual([]);
    expect(wybierzKomornikow(wszyscy.slice(0, 4), "windykacja", 3)).toHaveLength(4);
  });
});
