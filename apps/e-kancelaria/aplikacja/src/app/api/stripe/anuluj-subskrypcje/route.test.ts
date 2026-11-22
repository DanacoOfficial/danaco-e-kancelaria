// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const zadanie = (cialo: unknown, naglowki: Record<string, string> = { "x-worker-secret": "sekret-workera" }) =>
  new NextRequest("https://e-kancelaria.app/api/stripe/anuluj-subskrypcje", {
    method: "POST", headers: { "Content-Type": "application/json", ...naglowki },
    body: typeof cialo === "string" ? cialo : JSON.stringify(cialo),
  });

beforeEach(() => {
  vi.stubEnv("WORKER_SECRET", "sekret-workera");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_przyklad");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/stripe/anuluj-subskrypcje (usunięcie konta z aktywnym planem)", () => {
  it("anuluje każdą wskazaną subskrypcję natychmiast (DELETE)", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const odp = await POST(zadanie({ subskrypcje: ["sub_abc123456", "sub_def123456"] }));
    expect(odp.status).toBe(200);
    expect(await odp.json()).toEqual({ ok: true, wyniki: { sub_abc123456: "anulowana", sub_def123456: "anulowana" } });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [adres, opcje] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(adres).toBe("https://api.stripe.com/v1/subscriptions/sub_abc123456");
    expect(opcje.method).toBe("DELETE");
  });

  it("subskrypcja już nieistniejąca w Stripe (404) nie blokuje usunięcia konta", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
    const odp = await POST(zadanie({ subskrypcje: ["sub_abc123456"] }));
    expect(odp.status).toBe(200);
    expect(await odp.json()).toMatchObject({ ok: true, wyniki: { sub_abc123456: "juz_nieistnieje" } });
  });

  it("błąd Stripe: 502, żeby Worker nie usunął konta z płacącą subskrypcją", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    const odp = await POST(zadanie({ subskrypcje: ["sub_abc123456"] }));
    expect(odp.status).toBe(502);
    expect(await odp.json()).toMatchObject({ ok: false });
  });

  it("bez sekretu Workera: 401 i Stripe nie jest wołany", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await POST(zadanie({ subskrypcje: ["sub_abc123456"] }, {}))).status).toBe(401);
    expect((await POST(zadanie({ subskrypcje: ["sub_abc123456"] }, { "x-worker-secret": "zly" }))).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([[{}], [{ subskrypcje: [] }], [{ subskrypcje: ["../x"] }], [{ subskrypcje: [5] }], ["{zly"]])(
    "niepoprawne dane %j: 400", async (cialo) => {
      vi.stubGlobal("fetch", vi.fn());
      expect((await POST(zadanie(cialo))).status).toBe(400);
    });
});
