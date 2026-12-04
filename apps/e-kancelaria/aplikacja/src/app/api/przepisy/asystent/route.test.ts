// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const zwroc = vi.fn(async () => undefined);
let wynikZuzycia: unknown;
vi.mock("@/lib/limit-lex-ai", () => ({ zuzyjZapytanieAi: vi.fn(async () => wynikZuzycia) }));
vi.mock("@/lib/uslugi-ai", () => ({
  WYSZUKIWARKA: { nazwa: "wyszukiwarka", sekret: "", adres: "https://worker.test" },
  policzWywolanie: () => ({ przekroczony: false }),
  zapiszZuzycie: async () => undefined,
  znacznikUslugi: () => ({}),
}));
vi.mock("@/lib/asystent-cli", () => ({ asystentCliWlaczony: () => false, zapytajAsystentaCli: vi.fn(), LIMIT_ASYSTENTA_CLI_MS: 1000 }));

import { POST } from "./route";

const zadanie = (cialo: unknown) => POST(new NextRequest("https://e-kancelaria.app/api/przepisy/asystent", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cialo),
}));

beforeEach(() => {
  zwroc.mockClear();
  wynikZuzycia = { ok: true, id: "z-1", zwroc };
  vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("model nie powinien być wołany"); }));
});
afterEach(() => { vi.unstubAllGlobals(); });

describe("POST /api/przepisy/asystent: zapytanie AI rozliczane w koncie", () => {
  it("limit wyczerpany: 402 z kodem, model nie jest wołany", async () => {
    wynikZuzycia = { ok: false, status: 402, kod: "limit_wyczerpany", komunikat: "Limit wykorzystany." };
    const odp = await zadanie({ zapytanie: "zasiedzenie nieruchomości", trafienia: [] });
    expect(odp.status).toBe(402);
    expect(await odp.json()).toMatchObject({ ok: false, kod: "limit_wyczerpany" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("brak sesji: 401 wymagane_konto", async () => {
    wynikZuzycia = { ok: false, status: 401, kod: "wymagane_konto", komunikat: "Wyszukiwarka z asystentem wymaga konta" };
    expect((await zadanie({ zapytanie: "zasiedzenie" })).status).toBe(401);
  });

  it("za krótkie zapytanie: 400 przed rozliczeniem (zapytanie nie jest zużywane)", async () => {
    const { zuzyjZapytanieAi } = await import("@/lib/limit-lex-ai");
    vi.mocked(zuzyjZapytanieAi).mockClear();
    expect((await zadanie({ zapytanie: "ab" })).status).toBe(400);
    expect(zuzyjZapytanieAi).not.toHaveBeenCalled();
  });

  it("asystent niedostępny po rozliczeniu: 503 i zwrot zapytania", async () => {
    const odp = await zadanie({ zapytanie: "zasiedzenie nieruchomości" });
    expect(odp.status).toBe(503);
    expect(zwroc).toHaveBeenCalledTimes(1);
  });
});
