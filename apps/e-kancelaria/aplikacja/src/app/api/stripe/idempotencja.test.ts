// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import { kluczIdempotencji, sesjaKasy } from "./idempotencja";

describe("kluczIdempotencji", () => {
  const p = new URLSearchParams({ mode: "payment", "metadata[caseId]": "x" });
  const dzien = Date.UTC(2026, 9, 8, 10);

  it("jest stały dla tych samych parametrów w ciągu doby UTC", () => {
    expect(kluczIdempotencji("sprawa", p, dzien)).toBe(kluczIdempotencji("sprawa", new URLSearchParams(p), dzien + 3_600_000));
  });

  it("pomija expires_at: różnica tylko w nim nie zmienia klucza", () => {
    const a = new URLSearchParams(p); a.set("expires_at", "1900000000");
    const b = new URLSearchParams(p); b.set("expires_at", "1900009999");
    expect(kluczIdempotencji("produkt", a, dzien)).toBe(kluczIdempotencji("produkt", b, dzien));
    expect(kluczIdempotencji("produkt", a, dzien)).toBe(kluczIdempotencji("produkt", p, dzien));
  });

  it("zmienia się z parametrami, rodzajem i dniem", () => {
    const inny = new URLSearchParams(p);
    inny.set("metadata[caseId]", "y");
    const bazowy = kluczIdempotencji("sprawa", p, dzien);
    expect(kluczIdempotencji("sprawa", inny, dzien)).not.toBe(bazowy);
    expect(kluczIdempotencji("produkt", p, dzien)).not.toBe(bazowy);
    expect(kluczIdempotencji("sprawa", p, dzien + 86_400_000)).not.toBe(bazowy);
  });
});

describe("sesjaKasy", () => {
  const p = new URLSearchParams({ mode: "payment" });
  const klucze: string[] = [];
  const stripe = (...odpowiedzi: object[]) => {
    klucze.length = 0;
    vi.stubGlobal("fetch", vi.fn(async (_a: string, o: RequestInit) => {
      klucze.push(String((o.headers as Record<string, string>)["Idempotency-Key"]));
      return new Response(JSON.stringify(odpowiedzi.shift()), { status: 200 });
    }));
  };
  afterEach(() => vi.unstubAllGlobals());

  it("otwarta sesja spod klucza wraca bez drugiego żądania", async () => {
    stripe({ url: "https://checkout.stripe.com/a", status: "open" });
    expect((await sesjaKasy("sk", p, "ek-sprawa-1")).sesja.url).toBe("https://checkout.stripe.com/a");
    expect(klucze).toEqual(["ek-sprawa-1"]);
  });

  it("zamknięta sesja z pamięci Stripe (odrzucona płatność odroczona) daje nową sesję z kluczem ponowienia", async () => {
    stripe({ url: null, status: "complete" }, { url: "https://checkout.stripe.com/b", status: "open" });
    const { ok, sesja } = await sesjaKasy("sk", p, "ek-sprawa-1");
    expect([ok, sesja.url]).toEqual([true, "https://checkout.stripe.com/b"]);
    expect(klucze[1]).toMatch(/^ek-sprawa-1-ponowienie-[0-9a-f]{16}$/);
  });
});
