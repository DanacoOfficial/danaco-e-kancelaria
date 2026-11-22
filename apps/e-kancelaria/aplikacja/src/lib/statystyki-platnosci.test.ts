// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import { pobierzPlatnosci } from "./statystyki";

const poprzedniKlucz = process.env.STRIPE_SECRET_KEY;

afterEach(() => {
  vi.unstubAllGlobals();
  if (poprzedniKlucz === undefined) delete process.env.STRIPE_SECRET_KEY;
  else process.env.STRIPE_SECRET_KEY = poprzedniKlucz;
});

describe("pobierzPlatnosci", () => {
  it("pobiera wszystkie strony Stripe i agreguje każdą sesję", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_statystyki";
    const pierwsza = Array.from({ length: 100 }, (_, i) => ({
      id: `cs_${i + 1}`,
      status: i === 0 ? "open" : i === 1 ? "expired" : "complete",
      payment_status: i < 2 ? "unpaid" : "paid",
      amount_total: i < 2 ? null : 100,
      created: Math.floor(Date.now() / 1000) - i,
    }));
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = new URL(String(input));
      if (url.searchParams.get("starting_after")) {
        return new Response(JSON.stringify({
          data: [{ id: "cs_101", status: "complete", payment_status: "paid", amount_total: 200, created: Math.floor(Date.now() / 1000) - 100 }],
          has_more: false,
        }), { status: 200 });
      }
      return new Response(JSON.stringify({ data: pierwsza, has_more: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const wynik = await pobierzPlatnosci(30);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(new URL(String(fetchMock.mock.calls[1][0])).searchParams.get("starting_after")).toBe("cs_100");
    expect(wynik).toMatchObject({
      sesji: 101,
      oplaconych: 99,
      otwartych: 1,
      wygaslych: 1,
      kwota_oplacona_zl: 100,
      ostatnie: expect.arrayContaining([expect.objectContaining({ id: "cs_1" })]),
    });
    expect(wynik?.ostatnie).toHaveLength(12);
    expect(wynik?.niepelne).toBe(false);
  });

  it("zatrzymuje stronicowanie po 50 stronach i oznacza wynik jako niepełny", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_statystyki";
    let numer = 0;
    const fetchMock = vi.fn(async () => {
      numer++;
      const data = Array.from({ length: 100 }, (_, i) => ({
        id: `cs_${numer}_${i}`, status: "complete", payment_status: "paid", amount_total: 100, created: 1,
      }));
      return new Response(JSON.stringify({ data, has_more: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const wynik = await pobierzPlatnosci(30);

    expect(fetchMock).toHaveBeenCalledTimes(50);
    expect(wynik).toMatchObject({ sesji: 5000, oplaconych: 5000, niepelne: true });
  });

  it("kwota PLN nie miesza się z płatnościami w EUR (LexArena)", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_statystyki";
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      data: [
        { id: "cs_pln", status: "complete", payment_status: "paid", amount_total: 14900, currency: "pln", created: 1 },
        { id: "cs_eur", status: "complete", payment_status: "paid", amount_total: 4900, currency: "eur", created: 2 },
      ],
      has_more: false,
    }), { status: 200 })));

    const wynik = await pobierzPlatnosci(30);

    expect(wynik).toMatchObject({ oplaconych: 2, kwota_oplacona_zl: 149, kwota_oplacona_eur: 49 });
    expect(wynik?.ostatnie.map((s) => s.waluta)).toEqual(["pln", "eur"]);
  });
});
