// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import worker from "../src/index";
import { bazaD1, kontekst, srodowisko } from "./mocks";

async function preflight(sciezka: string, metoda: string, pochodzenie = "https://e-kancelaria.app") {
  const ctx = kontekst();
  return worker.fetch(
    new Request(`https://api.e-kancelaria.app${sciezka}`, {
      method: "OPTIONS",
      headers: {
        Origin: pochodzenie,
        "Access-Control-Request-Method": metoda,
        "cf-connecting-ip": "198.51.100.200",
      },
    }),
    srodowisko(bazaD1()), ctx as unknown as ExecutionContext,
  );
}

describe("CORS: preflight przeglądarki", () => {
  it("zapis profilu (PATCH /users/me/profil) jest dozwolony", async () => {
    const odp = await preflight("/users/me/profil", "PATCH");
    expect(odp.status).toBe(204);
    const metody = (odp.headers.get("Access-Control-Allow-Methods") ?? "").split(/,\s*/);
    expect(metody).toContain("PATCH");
    expect(odp.headers.get("Access-Control-Allow-Credentials")).toBe("true");
  });

  it("każda metoda użyta w trasach Workera jest na liście dozwolonych", async () => {
    const zrodlo = readFileSync(path.join(__dirname, "..", "src", "index.ts"), "utf8");
    // HEAD należy do metod bezpiecznych dla CORS (jak GET i POST), więc nie wymaga wpisu.
    const uzyte = new Set([...zrodlo.matchAll(/request\.method === "([A-Z]+)"/g)].map((m) => m[1]).filter((m) => m !== "HEAD"));
    expect(uzyte.size).toBeGreaterThan(1);
    const odp = await preflight("/cases", "POST");
    const dozwolone = new Set((odp.headers.get("Access-Control-Allow-Methods") ?? "").split(/,\s*/));
    for (const metoda of uzyte) expect(dozwolone, `brak ${metoda} w Allow-Methods`).toContain(metoda);
  });

  it("obce pochodzenie nie dostaje własnej wartości Allow-Origin", async () => {
    const odp = await preflight("/users/me/profil", "PATCH", "https://zly.example");
    expect(odp.headers.get("Access-Control-Allow-Origin")).toBe("https://e-kancelaria.app");
  });
});
