// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect, vi, beforeEach } from "vitest";

// Model API repozytorium (27.10.2026): 3 306 jednostek, limit ≤ 100, offset ≤ 200 (głębszy offset zwraca ostatnią
// dostępną stronę), komornicy rewirami sądów rejonowych.
type J = { id: string; rodzaj: string; szczebel: string; wojewodztwo: string; sad_rejonowy_id?: string };
const WOJ = ["mazowieckie", "slaskie", "lubuskie", "opolskie"];
const JEDNOSTKI: J[] = [];
let n = 1;
for (const w of WOJ) {
  for (let i = 0; i < 40; i++) JEDNOSTKI.push({ id: String(n++), rodzaj: "sad", szczebel: i < 30 ? "rejonowy" : "okregowy", wojewodztwo: w });
  for (let i = 0; i < 60; i++) JEDNOSTKI.push({ id: String(n++), rodzaj: "prokuratura", szczebel: "rejonowy", wojewodztwo: w });
}
// komornicy: mazowieckie 434 (> 300), śląskie 319 (> 300), reszta mniej — każdy w rewirze sądu rejonowego swojego województwa
const LICZBA_KOMORNIKOW: Record<string, number> = { mazowieckie: 434, slaskie: 319, lubuskie: 56, opolskie: 40 };
for (const w of WOJ) {
  const sadyRejonowe = JEDNOSTKI.filter((j) => j.rodzaj === "sad" && j.szczebel === "rejonowy" && j.wojewodztwo === w);
  for (let i = 0; i < LICZBA_KOMORNIKOW[w]; i++) {
    JEDNOSTKI.push({ id: String(n++), rodzaj: "kancelaria_komornicza", szczebel: "", wojewodztwo: w, sad_rejonowy_id: sadyRejonowe[i % sadyRejonowe.length].id });
  }
}
const wywolania = { przegladaj: 0, komornicy: 0 };

vi.mock("@/lib/instytucje", () => ({
  przegladajJednostki: vi.fn(async (p: { rodzaj?: string; wojewodztwo?: string; szczebel?: string; limit?: number; offset?: number }) => {
    wywolania.przegladaj++;
    const limit = Math.min(p.limit ?? 25, 100);
    const offset = Math.min(p.offset ?? 0, 200);
    const pasuje = JEDNOSTKI.filter((j) => (!p.rodzaj || j.rodzaj === p.rodzaj) && (!p.wojewodztwo || j.wojewodztwo === p.wojewodztwo) && (!p.szczebel || j.szczebel === p.szczebel));
    const wyniki = pasuje.slice(offset, offset + limit);
    return { dane: { razem: pasuje.length, offset, limit, pokazano: wyniki.length, wyniki }, blad: null };
  }),
  komornicySadu: vi.fn(async (sadId: number) => {
    wywolania.komornicy++;
    const kancelarie = JEDNOSTKI.filter((j) => j.sad_rejonowy_id === String(sadId)).map((j) => ({ jednostka_id: j.id }));
    return { dane: { liczba: kancelarie.length, kancelarie, ucieto: false }, blad: null };
  }),
  slownikiRepozytorium: vi.fn(async () => ({
    dane: {
      rodzaje: [], wydzialy: [],
      szczeble: [{ rodzaj: "sad", szczebel: "rejonowy", liczba: 120 }, { rodzaj: "sad", szczebel: "okregowy", liczba: 40 }, { rodzaj: "prokuratura", szczebel: "rejonowy", liczba: 240 }],
      wojewodztwa: WOJ.map((w) => ({ wojewodztwo: w, liczba: 1 })),
    },
    blad: null,
  })),
  stanRepozytorium: vi.fn(async () => ({ dane: { biegi: [], ostatnia_udana_aktualizacja: "2026-10-20T00:00:00Z" }, blad: null })),
}));

import { idJednostek, jednostkiSegmentu, MAKS_WYKAZU } from "./mapa-jednostek";

beforeEach(() => { wywolania.przegladaj = 0; wywolania.komornicy = 0; });

describe("idJednostek przy płytkim stronicowaniu API (offset ≤ 200)", () => {
  it("zbiera komplet jednostek bez powtórzeń, choć żaden filtr nie pokazuje więcej niż 300", async () => {
    const wpisy = await idJednostek();
    const ids = wpisy.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(JEDNOSTKI.length);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
    expect(MAKS_WYKAZU).toBe(300);
  });

  it("komorników z województw ponad 300 bierze rewirami sądów rejonowych", async () => {
    const wpisy = await idJednostek();
    const komornicyMaz = JEDNOSTKI.filter((j) => j.rodzaj === "kancelaria_komornicza" && j.wojewodztwo === "mazowieckie").map((j) => Number(j.id));
    expect(komornicyMaz).toHaveLength(434);
    for (const id of komornicyMaz) expect(wpisy.some((w) => w.id === id), `komornik ${id}`).toBe(true);
    expect(wywolania.komornicy).toBe(JEDNOSTKI.filter((j) => j.rodzaj === "sad" && j.szczebel === "rejonowy").length);
  });

  it("nie kręci się w kółko, gdy API zawija offset — liczba wywołań wykazu jest ograniczona", async () => {
    await idJednostek();
    // 3 rodzaje + (sądy 160 ≤ 300: 2 strony) + prokuratury (240 ≤ 300: 3 strony) + komornicy 4 województwa × ≤ 3 strony
    expect(wywolania.przegladaj).toBeLessThan(40);
  });

  it("segment 7 obejmuje wszystkie jednostki (≤ 5 000), kolejne segmenty są puste", async () => {
    const wszystkie = await idJednostek();
    expect(jednostkiSegmentu(wszystkie, 7)).toHaveLength(wszystkie.length);
    expect(jednostkiSegmentu(wszystkie, 8)).toHaveLength(0);
  });
});
