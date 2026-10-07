import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { generateStripeSignatureForTest } from "@/lib/stripe-signature";
import { POST } from "./route";

const SEKRET_STRIPE = "whsec_testowy_abcdef1234567890abcdef1234567890";

let przekazane: Array<{ adres: string; cialo: string }>;

beforeEach(() => {
  przekazane = [];
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", SEKRET_STRIPE);
  vi.stubEnv("WORKER_SECRET", "sekret-workera-testowy");
  vi.stubEnv("WORKER_URL", "https://worker.test");
  vi.stubGlobal("fetch", vi.fn(async (adres: string, opcje?: RequestInit) => {
    przekazane.push({ adres, cialo: String(opcje?.body ?? "") });
    return new Response("{}", { status: 200 });
  }));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

async function wyslij(zdarzenie: unknown) {
  const cialo = JSON.stringify(zdarzenie);
  const zadanie = new NextRequest("https://e-kancelaria.app/api/stripe/webhook", {
    method: "POST", body: cialo, headers: { "stripe-signature": generateStripeSignatureForTest(cialo, SEKRET_STRIPE) },
  });
  return POST(zadanie);
}

const typy = () => przekazane.map((p) => (JSON.parse(p.cialo) as { type: string }).type);

describe("Webhook Stripe w witrynie: zamówienia produktów i abonamenty", () => {
  it("sesja zamówienia produktu idzie do Workera bez kontroli cennika pakietów (kwotę sprawdza Worker)", async () => {
    const odp = await wyslij({
      id: "evt_1", type: "checkout.session.completed",
      data: { object: { id: "cs_1", amount_total: 4_900, currency: "eur", metadata: { zamowienieId: "z-1", produktId: "b2b-starter" } } },
    });
    expect(odp.status).toBe(200);
    expect(await odp.json()).toEqual({ received: true });
    expect(przekazane).toHaveLength(1);
    expect(przekazane[0].adres).toBe("https://worker.test/webhook");
    expect(typy()).toEqual(["checkout.session.completed"]);
  });

  it("nieudane przekazanie zamówienia produktu: 502, żeby Stripe ponowił dostawę", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    vi.useFakeTimers();
    const wynik = wyslij({
      id: "evt_2", type: "checkout.session.completed",
      data: { object: { id: "cs_2", metadata: { zamowienieId: "z-2" } } },
    });
    await vi.runAllTimersAsync();
    const odp = await wynik;
    vi.useRealTimers();
    expect(odp.status).toBe(502);
  });

  it.each([
    "invoice.paid", "invoice.payment_failed", "customer.subscription.updated", "customer.subscription.deleted",
    "charge.refunded", "checkout.session.async_payment_failed",
  ])("zdarzenie %s jest przekazywane do Workera", async (typ) => {
    const odp = await wyslij({ id: "evt_3", type: typ, data: { object: { id: "obj_1", subscription: "sub_1" } } });
    expect(odp.status).toBe(200);
    expect(typy()).toEqual([typ]);
  });

  it("zdarzenie spoza listy jest pomijane", async () => {
    const odp = await wyslij({ id: "evt_4", type: "customer.created", data: { object: {} } });
    expect(await odp.json()).toMatchObject({ received: true, handled: false });
    expect(przekazane).toHaveLength(0);
  });

  it("sesja pakietu z kreatora nadal podlega kontroli ceny: zła kwota daje alert zamiast zlecenia", async () => {
    await wyslij({
      id: "evt_5", type: "checkout.session.completed",
      data: { object: { id: "cs_5", amount_total: 100, metadata: { caseId: "c-1", planId: "pro", addons: "" } } },
    });
    expect(typy()).toEqual(["ekancelaria.kwota_niezgodna"]);
  });

  it("obca sesja (bez sprawy i bez zamówienia) nie trafia do Workera", async () => {
    const odp = await wyslij({ id: "evt_6", type: "checkout.session.completed", data: { object: { id: "cs_6", metadata: {} } } });
    expect(await odp.json()).toMatchObject({ handled: false, powod: "obca_sesja" });
    expect(przekazane).toHaveLength(0);
  });

  it("zły podpis: 400", async () => {
    const zadanie = new NextRequest("https://e-kancelaria.app/api/stripe/webhook", {
      method: "POST", body: "{}", headers: { "stripe-signature": "t=1,v1=zly" },
    });
    expect((await POST(zadanie)).status).toBe(400);
  });
});
