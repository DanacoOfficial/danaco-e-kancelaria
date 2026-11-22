// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/lexarena-pdf", () => ({ pdfRaportuLexArena: vi.fn(async () => new Uint8Array([37, 80, 68, 70])) }));

import { GET } from "./route";

const ID = "11111111-2222-4333-8444-555555555555";
const TOKEN = "a".repeat(64);
let odpowiedz: Response;

beforeEach(() => {
  vi.stubEnv("WORKER_SECRET", "sekret-testowy");
  vi.stubEnv("WORKER_URL", "https://worker.test");
  odpowiedz = Response.json({ ok: true, raport: { ocena: {} } });
  vi.stubGlobal("fetch", vi.fn(async () => odpowiedz.clone()));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const pobierz = () => GET(new NextRequest(`https://e-kancelaria.app/api/lexarena/raport?id=${ID}&token=${TOKEN}`));

describe("GET /api/lexarena/raport", () => {
  it("wydaje PDF dla aktywnego dostępu", async () => {
    const odp = await pobierz();
    expect(odp.status).toBe(200);
    expect(odp.headers.get("Content-Type")).toBe("application/pdf");
  });

  it("odmowa Workera (wygasły lub odwołany dostęp) daje 403, a nie „raport niegotowy”", async () => {
    for (const kod of [401, 403, 410]) {
      odpowiedz = Response.json({ ok: false, error: "dostep_wygasl" }, { status: kod });
      expect((await pobierz()).status, String(kod)).toBe(403);
    }
  });

  it("niekompletny raport nadal daje 409", async () => {
    odpowiedz = Response.json({ ok: true, raport: null });
    expect((await pobierz()).status).toBe(409);
  });
});
