// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const request = (body: unknown, headers: Record<string, string> = { "x-worker-secret": "sekret-workera" }) =>
  new NextRequest("https://e-kancelaria.app/api/stripe/refund-subscription-cancel", {
    method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body),
  });

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  vi.stubEnv("WORKER_SECRET", "sekret-workera");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_przyklad");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/stripe/refund-subscription-cancel (Worker, D12)", () => {
  it("bez sekretu Workera: 401 i żadnego wywołania Stripe", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await POST(request({ subscription: "sub_abc123" }, {}))).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("druga opłacona sesja (bez obciążenia): anulowanie DELETE", async () => {
    const fetchMock = vi.fn(async () => json({}));
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(request({ subscription: "sub_abc123" }));
    expect(await res.json()).toEqual({ result: "cancelled" });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.stripe.com/v1/subscriptions/sub_abc123");
    expect(init.method).toBe("DELETE");
  });

  it("zwrot powiązany z subskrypcją e-kancelarii (ta sama faktura): anulowanie", async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === "DELETE") return json({ status: "canceled" });
      if (url.includes("/subscriptions/")) return json({ id: "sub_abc123", customer: "cus_1", metadata: { serwis: "e-kancelaria" } });
      if (url.includes("/invoices/")) return json({ id: "in_1", subscription: "sub_abc123" });
      return json({}, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(request({ subscription: "sub_abc123", charge: { id: "ch_1", customer: "cus_1", invoice: "in_1" } }));
    expect(await res.json()).toEqual({ result: "cancelled" });
  });

  it("zwrot bez powiązania (subskrypcja innego serwisu): unrelated, bez anulowania", async () => {
    const fetchMock = vi.fn(async () => json({ id: "sub_abc123", metadata: { serwis: "danaco-lex" } }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(request({ subscription: "sub_abc123", charge: { id: "ch_1", invoice: "in_1" } }));
    expect(await res.json()).toEqual({ result: "unrelated" });
    expect(fetchMock.mock.calls.some((c) => (c as unknown as [string, RequestInit])[1]?.method === "DELETE")).toBe(false);
  });

  it("Stripe niedostępny przy sprawdzaniu powiązania: 502 (Worker odpowie Stripe 502 i dostanie ponowienie)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({}, 503)));
    expect((await POST(request({ subscription: "sub_abc123", charge: { id: "ch_1" } }))).status).toBe(502);
  });

  it("nieprawidłowy identyfikator subskrypcji: 400", async () => {
    vi.stubGlobal("fetch", vi.fn());
    expect((await POST(request({ subscription: "cus_123" }))).status).toBe(400);
  });
});
