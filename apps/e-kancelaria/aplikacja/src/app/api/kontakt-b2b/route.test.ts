// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const poczta = vi.hoisted(() => ({ wyslijFormularz: vi.fn() }));
vi.mock("@/lib/poczta", () => poczta);

import { POST } from "./route";

const zadanie = (cialo: unknown) =>
  new NextRequest("https://e-kancelaria.app/api/kontakt-b2b", {
    method: "POST",
    body: JSON.stringify(cialo),
    headers: { "Content-Type": "application/json" },
  });

const DANE = {
  name: "Jan Nowak", email: "jan@example.com", company: "Kancelaria Nowak", type: "kancelaria",
  message: "Prośba o demo dla kancelarii.",
};

afterEach(() => vi.restoreAllMocks());

describe("POST /api/kontakt-b2b: adres w komunikacie błędu zależy od rodzaju zapytania", () => {
  it("kancelaria dostaje kancelarie@, firma b2b@", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    poczta.wyslijFormularz.mockResolvedValue({ ok: false, kod: "proxy_nieosiagalny" });
    const kancelaria = await POST(zadanie(DANE));
    expect(kancelaria.status).toBe(502);
    expect(((await kancelaria.json()) as { error: string }).error).toContain("kancelarie@e-kancelaria.app");
    const firma = await POST(zadanie({ ...DANE, type: "firma" }));
    expect(((await firma.json()) as { error: string }).error).toContain("b2b@e-kancelaria.app");
  });
});
