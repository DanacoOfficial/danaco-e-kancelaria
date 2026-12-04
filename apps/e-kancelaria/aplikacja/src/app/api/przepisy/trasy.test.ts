// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const przepisy = vi.hoisted(() => ({
  szukajWBazie: vi.fn(),
  pobierzLinieOrzecznicza: vi.fn(),
  pobierzPowolania: vi.fn(),
  pobierzPelneOrzeczenie: vi.fn(),
}));

vi.mock("@/lib/sesja", () => ({ czyZalogowany: vi.fn(async () => true) }));
vi.mock("@/lib/przepisy", () => ({
  ...przepisy,
  ZAKRESY_SZUKANIA: ["przepisy", "orzecznictwo", "komentarze", "linie"],
}));

import { POST as szukaj } from "./szukaj/route";
import { POST as linia } from "./linia/route";
import { POST as orzeczenie } from "./orzeczenie/route";
import { POST as asystent } from "./asystent/route";
import { zrodloDozwolone } from "./zrodlo";

const zadanie = (trasa: string, cialo: unknown, origin?: string) =>
  new NextRequest(`https://e-kancelaria.app/api/przepisy/${trasa}`, {
    method: "POST",
    body: JSON.stringify(cialo),
    headers: { "Content-Type": "application/json", "x-real-ip": "203.0.113.7", ...(origin ? { origin } : {}) },
  });

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://e-kancelaria.app");
  przepisy.szukajWBazie.mockResolvedValue({ fraza: "x", przepisy: [], orzecznictwo: [], komentarze: [], linie: [] });
  przepisy.pobierzLinieOrzecznicza.mockResolvedValue({ linia: [] });
  przepisy.pobierzPowolania.mockResolvedValue({ powolania: [] });
  przepisy.pobierzPelneOrzeczenie.mockResolvedValue({ znaleziono: true, tekst: "t" });
});
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe("kontrola Origin w strefie prawa", () => {
  it("odrzuca domenę, która tylko zaczyna się od adresu witryny", async () => {
    const obca = "https://e-kancelaria.app.obca.pl";
    expect((await szukaj(zadanie("szukaj", { zapytanie: "najem lokalu" }, obca))).status).toBe(403);
    expect((await linia(zadanie("linia", { zapytanie: "najem lokalu" }, obca))).status).toBe(403);
    expect((await orzeczenie(zadanie("orzeczenie", { id: 5 }, obca))).status).toBe(403);
    expect((await asystent(zadanie("asystent", { zapytanie: "najem lokalu" }, obca))).status).toBe(403);
    expect(przepisy.szukajWBazie).not.toHaveBeenCalled();
  });

  it("przepuszcza własną domenę, wersję z www i żądanie bez nagłówka Origin", async () => {
    expect(zrodloDozwolone("https://e-kancelaria.app")).toBe(true);
    expect(zrodloDozwolone("https://www.e-kancelaria.app")).toBe(true);
    expect(zrodloDozwolone(null)).toBe(true);
    expect(zrodloDozwolone("https://e-kancelaria.app:8443")).toBe(false);
    const odp = await szukaj(zadanie("szukaj", { zapytanie: "najem lokalu" }, "https://e-kancelaria.app"));
    expect(odp.status).toBe(200);
  });
});

describe("linia orzecznicza — powołania", () => {
  it("pusty identyfikator nie zasłania sygnatury", async () => {
    const odp = await linia(zadanie("linia", { tryb: "powolania", id: null, sygnatura: "III CZP 45/19" }));
    expect(odp.status).toBe(200);
    expect(przepisy.pobierzPowolania).toHaveBeenCalledWith({ sygnatura: "III CZP 45/19" }, "");
  });

  it("dodatni identyfikator ma pierwszeństwo, a brak obu daje 400", async () => {
    await linia(zadanie("linia", { tryb: "powolania", id: 77, sygnatura: "I CSK 1/20" }));
    expect(przepisy.pobierzPowolania).toHaveBeenCalledWith({ id: 77 }, "");
    expect((await linia(zadanie("linia", { tryb: "powolania", id: 0 }))).status).toBe(400);
  });

  it("jedno wyszukiwanie (linia i powołania 12 orzeczeń) mieści się w limicie, a odpowiedzi z pamięci go nie zużywają", async () => {
    const zAdresu = (cialo: unknown) => new NextRequest("https://e-kancelaria.app/api/przepisy/linia", {
      method: "POST", body: JSON.stringify(cialo), headers: { "Content-Type": "application/json", "x-real-ip": "198.51.100.44" },
    });
    expect((await linia(zAdresu({ zapytanie: "sprzeciw od nakazu" }))).status).toBe(200);
    for (let i = 1; i <= 12; i++) expect((await linia(zAdresu({ tryb: "powolania", id: 1000 + i }))).status).toBe(200);
    for (let i = 0; i < 50; i++) expect((await linia(zAdresu({ tryb: "powolania", id: 1001 }))).status).toBe(200);
    expect(przepisy.pobierzPowolania).toHaveBeenCalledTimes(12);
  });
});
