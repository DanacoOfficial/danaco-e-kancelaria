// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/instytucje", () => {
  const wszystkie = Array.from({ length: 250 }, (_, i) => ({ id: String(i + 1), nazwa: `Jednostka ${i + 1}` }));
  return {
    przegladajJednostki: vi.fn(async ({ limit, offset }: { limit: number; offset: number }) => ({
      dane: { razem: wszystkie.length, offset, limit, pokazano: 0, wyniki: wszystkie.slice(offset, offset + limit) },
      blad: null,
    })),
    slownikiRepozytorium: vi.fn(async () => ({ dane: { rodzaje: [], szczeble: [], wojewodztwa: [], wydzialy: [] }, blad: null })),
    komornicySadu: vi.fn(async () => ({ dane: { liczba: 0, kancelarie: [], ucieto: false }, blad: null })),
    stanRepozytorium: vi.fn(async () => ({
      dane: { biegi: [{ koniec: "2026-09-05T09:40:11Z", blad: "" }, { koniec: "2026-09-14T19:21:08Z", blad: "" }, { koniec: "2026-10-01T00:00:00Z", blad: "timeout" }] },
      blad: null,
    })),
  };
});

import { SEGMENTY_MAPY, STRONY_SPRZEDAZOWE, segmentMapy } from "./mapa-witryny";

const BAZA = "https://e-kancelaria.app";

describe("mapy witryny", () => {
  it("segmenty 0–7, każdy niepusty i bez powtórzeń adresów", async () => {
    expect(SEGMENTY_MAPY).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    for (const id of SEGMENTY_MAPY) {
      const wpisy = await segmentMapy(id);
      expect(wpisy.length, `segment ${id}`).toBeGreaterThan(0);
      const adresy = wpisy.map((w) => w.url);
      expect(new Set(adresy).size, `segment ${id}`).toBe(adresy.length);
    }
  });

  it("żaden adres nie występuje w dwóch segmentach (6.xml bez dublowania)", async () => {
    const wszystkie: string[] = [];
    for (const id of SEGMENTY_MAPY) for (const w of await segmentMapy(id)) wszystkie.push(w.url);
    expect(new Set(wszystkie).size).toBe(wszystkie.length);
  });

  it("lastmod każdego wpisu to poprawna data ISO", async () => {
    for (const id of SEGMENTY_MAPY) {
      for (const w of await segmentMapy(id)) {
        expect(Number.isNaN(new Date(w.lastModified as string).getTime()), `${w.url}`).toBe(false);
      }
    }
  });

  it("segment 6 to strony sprzedażowe i usługowe, /pomoc i /wzory", async () => {
    const adresy = (await segmentMapy(6)).map((w) => w.url.replace(BAZA, "") || "/");
    for (const s of STRONY_SPRZEDAZOWE) expect(adresy).toContain(s.sciezka);
    expect(adresy).toContain("/pomoc");
    expect(adresy).toContain("/wzory");
    expect(adresy.some((a) => a.startsWith("/przepisy"))).toBe(false);
  });

  it("segment 7 zawiera wszystkie jednostki z repozytorium, lastmod z ostatniego udanego biegu", async () => {
    const wpisy = await segmentMapy(7);
    expect(wpisy).toHaveLength(250);
    expect(wpisy[0].url).toBe(`${BAZA}/instytucje/jednostka/1`);
    expect(new Date(wpisy[0].lastModified as string).toISOString()).toBe("2026-09-14T19:21:08.000Z");
    expect(wpisy.length).toBeLessThanOrEqual(5000);
  });
});
