// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const ID = "11111111-2222-4333-8444-555555555555";
const TOKEN = "b".repeat(64);

interface Wywolanie { adres: string; opcje?: RequestInit }
let wywolania: Wywolanie[];
let odpowiedzWorkera: Response;
let odpowiedzStripe: Response;

const daneWorkera = {
  ok: true, zamowienieId: ID, produktId: "lexarena-solo", nazwa: "LexArena Solo", rodzaj: "jednorazowy",
  email: "ola@example.com", kwotaGr: 47_900, waluta: "pln", okres: null, opis: "1 sesja symulacji (30-45 min)",
};

beforeEach(() => {
  wywolania = [];
  odpowiedzWorkera = new Response(JSON.stringify(daneWorkera), { status: 200 });
  odpowiedzStripe = new Response(JSON.stringify({ url: "https://checkout.stripe.test/c/pay/cs_test_1" }), { status: 200 });
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_klucz");
  vi.stubEnv("WORKER_SECRET", "sekret-workera-testowy");
  vi.stubEnv("WORKER_URL", "https://worker.test");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://e-kancelaria.app");
  vi.stubGlobal("fetch", vi.fn(async (adres: string, opcje?: RequestInit) => {
    wywolania.push({ adres, opcje });
    return adres.startsWith("https://api.stripe.com/") ? odpowiedzStripe.clone() : odpowiedzWorkera.clone();
  }));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const zadanie = (cialo: unknown) => POST(new NextRequest("https://e-kancelaria.app/api/stripe/produkt", {
  method: "POST", body: typeof cialo === "string" ? cialo : JSON.stringify(cialo),
}));

describe("POST /api/stripe/produkt", () => {
  it("kwota i walutę bierze z Workera (z sekretem), a nie z przeglądarki, i zwraca adres płatności", async () => {
    const odp = await zadanie({ zamowienieId: ID, token: TOKEN, kwotaGr: 1, waluta: "eur" });
    expect(odp.status).toBe(200);
    expect(await odp.json()).toEqual({ url: "https://checkout.stripe.test/c/pay/cs_test_1" });
    const [worker, stripe] = wywolania;
    expect(worker.adres).toBe(`https://worker.test/internal/produkty/zamowienie/${ID}?token=${TOKEN}`);
    expect((worker.opcje?.headers as Record<string, string>)["X-Worker-Secret"]).toBe("sekret-workera-testowy");
    expect(stripe.adres).toBe("https://api.stripe.com/v1/checkout/sessions");
    const p = new URLSearchParams(String(stripe.opcje?.body));
    expect(p.get("line_items[0][price_data][unit_amount]")).toBe("47900");
    expect(p.get("line_items[0][price_data][currency]")).toBe("pln");
    expect(p.get("mode")).toBe("payment");
    expect(p.get("metadata[zamowienieId]")).toBe(ID);
    expect((stripe.opcje?.headers as Record<string, string>).Authorization).toBe("Bearer sk_test_klucz");
  });

  it("abonament: tryb subscription i comiesięczne odnawianie z danych zamówienia", async () => {
    odpowiedzWorkera = new Response(JSON.stringify({ ...daneWorkera, produktId: "b2b-starter", nazwa: "Starter", rodzaj: "abonament", kwotaGr: 4_900, waluta: "eur", okres: "month" }), { status: 200 });
    await zadanie({ zamowienieId: ID, token: TOKEN });
    const p = new URLSearchParams(String(wywolania[1].opcje?.body));
    expect(p.get("mode")).toBe("subscription");
    expect(p.get("line_items[0][price_data][recurring][interval]")).toBe("month");
    expect(p.get("line_items[0][price_data][currency]")).toBe("eur");
  });

  it("abonament: sesja kasy wygasa w terminie ustalonym przez Workera (expires_at)", async () => {
    odpowiedzWorkera = new Response(JSON.stringify({
      ...daneWorkera, produktId: "b2b-starter", rodzaj: "abonament", kwotaGr: 4_900, waluta: "eur", okres: "month",
      sesjaWygasaAt: 1_900_000_000,
    }), { status: 200 });
    await zadanie({ zamowienieId: ID, token: TOKEN });
    expect(new URLSearchParams(String(wywolania[1].opcje?.body)).get("expires_at")).toBe("1900000000");
  });

  it("N3: konflikt rezerwacji abonamentu nie jest przedstawiany jako opłacone zamówienie", async () => {
    odpowiedzWorkera = new Response(JSON.stringify({ ok: false, kod: "ma_abonament" }), { status: 409 });
    const odp = await zadanie({ zamowienieId: ID, token: TOKEN });
    expect(odp.status).toBe(409);
    const { error } = await odp.json() as { error: string };
    expect(error).not.toMatch(/opłacone/);
    expect(error).toMatch(/trwa już inny zakup abonamentu/);
    odpowiedzWorkera = new Response(JSON.stringify({ ok: false, kod: "platnosc_w_toku" }), { status: 409 });
    expect((await (await zadanie({ zamowienieId: ID, token: TOKEN })).json()).error).toMatch(/w trakcie rozliczenia/);
    odpowiedzWorkera = new Response(JSON.stringify({ ok: false, kod: "juz_oplacone" }), { status: 409 });
    expect((await (await zadanie({ zamowienieId: ID, token: TOKEN })).json()).error).toMatch(/zostało już opłacone/);
    expect(wywolania.filter((w) => w.adres.startsWith("https://api.stripe.com/"))).toHaveLength(0);
  });

  it("rabat_niedostepny i nieznany kod 409 mają własne komunikaty, nigdy juz_oplacone", async () => {
    odpowiedzWorkera = new Response(JSON.stringify({ ok: false, kod: "rabat_niedostepny" }), { status: 409 });
    expect((await (await zadanie({ zamowienieId: ID, token: TOKEN })).json()).error).toMatch(/Rabat z listy oczekujących/);
    odpowiedzWorkera = new Response(JSON.stringify({ ok: false, kod: "cos_nowego" }), { status: 409 });
    const odp = await zadanie({ zamowienieId: ID, token: TOKEN });
    expect(odp.status).toBe(409);
    const { error } = await odp.json() as { error: string };
    expect(error).toBe("Nie można teraz otworzyć płatności za to zamówienie. Odśwież stronę.");
    expect(error).not.toMatch(/opłacone/);
  });

  it("nieprawidłowe dane: 400 i żadnego wywołania zewnętrznego", async () => {
    expect((await zadanie({ zamowienieId: "x", token: TOKEN })).status).toBe(400);
    expect((await zadanie({ zamowienieId: ID, token: "krótki" })).status).toBe(400);
    expect((await zadanie("{nie-json")).status).toBe(400);
    expect(wywolania).toHaveLength(0);
  });

  it("zamówienie nieznane: 404, już opłacone: 409, Worker niedostępny: 503, w żadnym przypadku nie powstaje sesja Stripe", async () => {
    odpowiedzWorkera = new Response(JSON.stringify({ ok: false, kod: "brak_zamowienia" }), { status: 404 });
    expect((await zadanie({ zamowienieId: ID, token: TOKEN })).status).toBe(404);
    odpowiedzWorkera = new Response(JSON.stringify({ ok: false, kod: "juz_oplacone" }), { status: 409 });
    expect((await zadanie({ zamowienieId: ID, token: TOKEN })).status).toBe(409);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("sieć"); }));
    expect((await zadanie({ zamowienieId: ID, token: TOKEN })).status).toBe(503);
    expect(wywolania.filter((w) => w.adres.startsWith("https://api.stripe.com/"))).toHaveLength(0);
  });

  it("odmowa Stripe: 502 bez ujawniania szczegółów", async () => {
    odpowiedzStripe = new Response(JSON.stringify({ error: { message: "Invalid currency" } }), { status: 400 });
    const odp = await zadanie({ zamowienieId: ID, token: TOKEN });
    expect(odp.status).toBe(502);
    expect(JSON.stringify(await odp.json())).not.toContain("Invalid currency");
  });

  it("bez konfiguracji płatności: 500", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    expect((await zadanie({ zamowienieId: ID, token: TOKEN })).status).toBe(500);
  });
  it("ponowienie tego samego zamówienia niesie ten sam klucz idempotencji Stripe (PŁ-01)", async () => {
    await zadanie({ zamowienieId: ID, token: TOKEN });
    await zadanie({ zamowienieId: ID, token: TOKEN });
    const klucze = wywolania
      .filter((w) => w.adres.startsWith("https://api.stripe.com/"))
      .map((w) => (w.opcje?.headers as Record<string, string>)["Idempotency-Key"]);
    expect(klucze).toHaveLength(2);
    expect(klucze[0]).toMatch(/^ek-produkt-[0-9a-f]{48}$/);
    expect(klucze[1]).toBe(klucze[0]);
  });
});
