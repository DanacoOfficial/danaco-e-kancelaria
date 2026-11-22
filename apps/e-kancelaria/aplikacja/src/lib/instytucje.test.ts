// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import { LIMIT_INSTYTUCJI_MS, PROBY_INSTYTUCJI, pobierzJednostke, slownikiRepozytorium, stanRepozytorium, sprawdzWlasciwosc } from "./instytucje";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("budżet czasu klienta instytucje-proxy", () => {
  it("obejmuje czekanie w kolejce proxy (5 s) i limit API (8 s)", () => {
    expect(LIMIT_INSTYTUCJI_MS).toBeGreaterThan((5 + 8) * 1000);
  });

  it("każda czynność, także słowniki i stan, czeka na proxy co najmniej tyle, ile proxy może pracować", async () => {
    const limity: number[] = [];
    const prawdziwy = AbortSignal.timeout.bind(AbortSignal);
    vi.spyOn(AbortSignal, "timeout").mockImplementation((ms: number) => {
      limity.push(ms);
      return prawdziwy(ms);
    });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: true, dane: {} }), { status: 200 })));
    await slownikiRepozytorium();
    await stanRepozytorium();
    await sprawdzWlasciwosc("Lublin");
    expect(limity).toHaveLength(3);
    for (const ms of limity) expect(ms).toBeGreaterThan(13_000);
  });
});

describe("ponawianie przy przeciążeniu API (503) i błędzie sieci", () => {
  it("po 503 ponawia i oddaje dane z udanej próby", async () => {
    let n = 0;
    vi.stubGlobal("fetch", vi.fn(async () => {
      n++;
      if (n === 1) return new Response(JSON.stringify({ ok: false, przyczyna: "Usługa przeciążona" }), { status: 503 });
      return new Response(JSON.stringify({ ok: true, dane: { id: 7, nazwa: "Sąd" } }), { status: 200 });
    }));
    const w = await pobierzJednostke(7);
    expect(n).toBe(2);
    expect(w.blad).toBeNull();
    expect((w.dane as { id: number }).id).toBe(7);
  });

  it("po wyczerpaniu prób oddaje błąd, nie wyjątek", async () => {
    let n = 0;
    vi.stubGlobal("fetch", vi.fn(async () => { n++; throw new Error("ECONNREFUSED"); }));
    const w = await pobierzJednostke(7);
    expect(n).toBe(PROBY_INSTYTUCJI);
    expect(w.dane).toBeNull();
    expect(w.blad).toMatch(/nie odpowiada/);
  });

  it("404 nie jest ponawiane", async () => {
    let n = 0;
    vi.stubGlobal("fetch", vi.fn(async () => { n++; return new Response(JSON.stringify({ ok: false, kod: "nie_znaleziono" }), { status: 404 }); }));
    const w = await pobierzJednostke(1);
    expect(n).toBe(1);
    expect(w.blad).toBe("nie_znaleziono");
  });
});
