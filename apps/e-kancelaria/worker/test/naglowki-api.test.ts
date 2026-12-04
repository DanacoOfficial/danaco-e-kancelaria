// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { bazaD1, kontekst, srodowisko } from "./mocks";

afterEach(() => vi.unstubAllGlobals());

async function zapytaj(sciezka: string) {
  const ctx = kontekst();
  const odp = await worker.fetch(
    new Request(`https://api.e-kancelaria.app${sciezka}`, { headers: { "cf-connecting-ip": "198.18.0.7" } }),
    srodowisko(bazaD1()), ctx as unknown as ExecutionContext,
  );
  await ctx.dokoncz();
  return odp;
}

describe("API: nagłówki bezpieczeństwa (BEZ-10)", () => {
  it("odpowiedź JSON ma zamkniętą CSP i nagłówki ochronne", async () => {
    const odp = await zapytaj("/health");
    expect(odp.headers.get("Content-Security-Policy")).toBe("default-src 'none'; frame-ancestors 'none'");
    expect(odp.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(odp.headers.get("X-Frame-Options")).toBe("DENY");
    expect(odp.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("nieznana trasa też dostaje CSP", async () => {
    const odp = await zapytaj("/nie-ma-takiej-trasy");
    expect(odp.status).toBe(404);
    expect(odp.headers.get("Content-Security-Policy")).toContain("default-src 'none'");
  });

  it("strona HTML wypisu z przypomnień dopuszcza tylko styl w atrybucie", async () => {
    const odp = await zapytaj("/abandonment/wypisz?e=a%40b.pl&p=zly");
    expect(odp.status).toBe(400);
    expect(odp.headers.get("Content-Type")).toContain("text/html");
    expect(odp.headers.get("Content-Security-Policy")).toContain("style-src 'unsafe-inline'");
    expect(odp.headers.get("Content-Security-Policy")).not.toContain("script-src");
  });
});
