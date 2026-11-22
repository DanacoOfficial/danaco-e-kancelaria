// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const ID = "aced3172-bab1-4761-8a73-c6e8c6c44026";
const INNY = "11111111-2222-4333-8444-555555555555";
let katalog: string;

const zadanie = (cialo: unknown, naglowki: Record<string, string> = { "x-worker-secret": "sekret-workera" }) =>
  new NextRequest("https://e-kancelaria.app/api/dokumenty/usun", {
    method: "POST", headers: { "Content-Type": "application/json", ...naglowki },
    body: typeof cialo === "string" ? cialo : JSON.stringify(cialo),
  });

beforeEach(async () => {
  katalog = await mkdtemp(path.join(os.tmpdir(), "usun-pdf-"));
  vi.stubEnv("DOKUMENTY_PDF_KATALOG", katalog);
  vi.stubEnv("WORKER_SECRET", "sekret-workera");
  for (const nazwa of [`${ID}-pismo-aaa.pdf`, `${ID}-raport-bbb.pdf`, `${INNY}-pismo-ccc.pdf`]) await writeFile(path.join(katalog, nazwa), "%PDF");
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(katalog, { recursive: true, force: true });
});

describe("POST /api/dokumenty/usun (usunięcie konta)", () => {
  it("z sekretem Workera usuwa PDF-y wskazanych spraw i tylko ich", async () => {
    const res = await POST(zadanie({ ids: [ID] }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, usuniete: 2 });
    // Katalog .usuniete trzyma znaczniki usunięcia (blokują zapis PDF ze składania, które już trwało).
    expect((await readdir(katalog)).filter((n) => !n.startsWith("."))).toEqual([`${INNY}-pismo-ccc.pdf`]);
  });

  it("bez sekretu albo ze złym sekretem: 401 i pliki zostają", async () => {
    expect((await POST(zadanie({ ids: [ID] }, {}))).status).toBe(401);
    expect((await POST(zadanie({ ids: [ID] }, { "x-worker-secret": "zly" }))).status).toBe(401);
    expect(await readdir(katalog)).toHaveLength(3);
  });

  it("pusty sekret w środowisku nie otwiera trasy", async () => {
    vi.stubEnv("WORKER_SECRET", "");
    expect((await POST(zadanie({ ids: [ID] }, { "x-worker-secret": "" }))).status).toBe(401);
  });

  it.each([[{}], [{ ids: [] }], [{ ids: [5] }], [{ ids: "x" }], [{ ids: Array.from({ length: 201 }, () => ID) }], ["{zly"]])(
    "niepoprawne dane %j: 400", async (cialo) => {
      expect((await POST(zadanie(cialo))).status).toBe(400);
    });

  it("identyfikator spoza wzorca nic nie usuwa", async () => {
    expect(await (await POST(zadanie({ ids: ["../etc"] }))).json()).toEqual({ ok: true, usuniete: 0 });
    expect(await readdir(katalog)).toHaveLength(3);
  });
});
