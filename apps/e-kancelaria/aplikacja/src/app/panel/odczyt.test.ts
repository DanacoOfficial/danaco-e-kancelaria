// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { odczytKonta, odczytListy } from "./odczyt";

const odp = (cialo: unknown, status = 200) => async () => new Response(JSON.stringify(cialo), { status });

describe("odczyt danych panelu (UI06)", () => {
  it("tylko poprawne 200 z pustą tablicą to pusta historia", async () => {
    expect(await odczytListy(odp({ cases: [] }), "cases")).toEqual({ stan: "ok", dane: [] });
  });

  it("503, przekroczony czas i odpowiedź bez listy to awaria, nie pusta historia", async () => {
    expect((await odczytListy(odp({ error: "x" }, 503), "cases")).stan).toBe("niedostepny");
    expect((await odczytListy(async () => { throw new DOMException("timeout", "TimeoutError"); }, "cases")).stan).toBe("niedostepny");
    expect((await odczytListy(odp({ cases: null }), "cases")).stan).toBe("niedostepny");
    expect((await odczytKonta(async () => new Response("<html>", { status: 200 }))).stan).toBe("niedostepny");
  });

  it("401 i 403 to brak dostępu (logowanie), a nie awaria", async () => {
    expect((await odczytKonta(odp({}, 401))).stan).toBe("brak_dostepu");
    expect((await odczytKonta(odp({}, 403))).stan).toBe("brak_dostepu");
  });
});
