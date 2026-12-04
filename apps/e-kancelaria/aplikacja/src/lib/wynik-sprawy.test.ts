// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { pobierzWynikSprawy } from "./wynik-sprawy";

const zadanie = () => new NextRequest("https://e-kancelaria.app/api/x");
const worker = (status: number, cialo: unknown) =>
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(cialo, { status })));

afterEach(() => vi.unstubAllGlobals());

describe("pobierzWynikSprawy", () => {
  it("analiza zakończona błędem daje 410 z komunikatem Workera", async () => {
    worker(200, { status: "error", error: "Analiza nie powiodła się." });
    expect(await pobierzWynikSprawy(zadanie(), "sprawa-123456")).toEqual({
      ok: false, status: 410, error: "Analiza nie powiodła się.",
    });
  });

  it("pending, paid i analyzing dają 409 jak dotąd", async () => {
    for (const status of ["pending", "paid", "analyzing"]) {
      worker(200, { status });
      const w = await pobierzWynikSprawy(zadanie(), "sprawa-123456");
      expect(w).toMatchObject({ ok: false, status: 409 });
    }
  });

  it("gotowy wynik przechodzi", async () => {
    worker(200, { status: "completed", result: { findings: [] } });
    expect(await pobierzWynikSprawy(zadanie(), "sprawa-123456")).toMatchObject({ ok: true });
  });
});
