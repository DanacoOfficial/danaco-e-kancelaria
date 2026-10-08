import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { generateStripeSignatureForTest } from "@/lib/stripe-signature";

const SEKRET = "whsec_test_etap3";
const SPRAWA = "6f1c2a8e-3b4d-4c5e-9f60-718293a4b5c6";

function zadanie(zdarzenie: unknown): NextRequest {
  const cialo = JSON.stringify(zdarzenie);
  return new NextRequest("https://e-kancelaria.app/api/stripe/webhook", {
    method: "POST",
    body: cialo,
    headers: { "stripe-signature": generateStripeSignatureForTest(cialo, SEKRET) },
  });
}

function sesja(nadpisz: Record<string, unknown> = {}) {
  return {
    id: "evt_1",
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_1",
        amount_total: 14900,
        payment_status: "paid",
        metadata: { caseId: SPRAWA, planId: "basic" },
        ...nadpisz,
      },
    },
  };
}

describe("webhook Stripe → Worker", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    process.env.STRIPE_WEBHOOK_SECRET = SEKRET;
    process.env.WORKER_SECRET = "sekret-workera-test";
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("opłacona sesja z poprawną kwotą trafia do Workera", async () => {
    const res = await POST(zadanie(sesja()));
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [adres, opcje] = fetchMock.mock.calls[0];
    expect(String(adres)).toMatch(/\/webhook$/);
    expect(JSON.parse(opcje.body).type).toBe("checkout.session.completed");
  });

  it("płatność z opóźnionym rozliczeniem przechodzi do Workera (decyduje payment_status)", async () => {
    const zdarzenie = { ...sesja(), type: "checkout.session.async_payment_succeeded" };
    const res = await POST(zadanie(zdarzenie));
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("kwota niezgodna z cennikiem: 200 bez ponowień i alert zamiast analizy", async () => {
    const res = await POST(zadanie(sesja({ amount_total: 100 })));
    expect(res.status).toBe(200);
    const d = await res.json();
    expect(d.powod).toBe("kwota_niezgodna");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).type).toBe("ekancelaria.kwota_niezgodna");
  });

  it("alert niezgodnej kwoty niesie identyfikator pochodny od zdarzenia Stripe (Worker pomija ponowioną dostawę)", async () => {
    await POST(zadanie(sesja({ amount_total: 100 })));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).id).toBe("ekancelaria.kwota_niezgodna:evt_1");
  });

  it("N2: wygasła sesja zamówienia abonamentu trafia do Workera (zwolnienie rezerwacji adresu)", async () => {
    const res = await POST(zadanie({
      id: "evt_wyg", type: "checkout.session.expired",
      data: { object: { id: "cs_wyg", status: "expired", metadata: { zamowienieId: "z-1", produktId: "b2b-starter" } } },
    }));
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).type).toBe("checkout.session.expired");
  });

  it("dodatek spoza cennika jest traktowany jak niezgodna kwota", async () => {
    const res = await POST(zadanie(sesja({ metadata: { caseId: SPRAWA, planId: "basic", addons: "lex-boost-plus" } })));
    expect((await res.json()).powod).toBe("kwota_niezgodna");
  });

  it("sesja innego serwisu (bez caseId) nie trafia do Workera", async () => {
    const res = await POST(zadanie(sesja({ metadata: {} })));
    expect((await res.json()).powod).toBe("obca_sesja");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("zwrot i spór są przekazywane do Workera", async () => {
    for (const typ of [
      "charge.refunded", "charge.dispute.created", "charge.dispute.closed", "checkout.session.async_payment_failed",
      "checkout.session.expired",
    ]) {
      fetchMock.mockClear();
      const res = await POST(zadanie({ id: "evt_x", type: typ, data: { object: { id: "ch_1" } } }));
      expect(res.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    }
  });

  describe("pełny zwrot za abonament: anulowanie subskrypcji wskazanej przez Workera", () => {
    const zwrot = () => zadanie({ id: "evt_z", type: "charge.refunded", data: { object: { id: "ch_z", refunded: true } } });
    const zWorkera = () => new Response(JSON.stringify({ ok: true, anulujSubskrypcje: "sub_123" }), { status: 200 });

    beforeEach(() => { process.env.STRIPE_SECRET_KEY = "sk_test_atrapa"; });
    afterEach(() => { delete process.env.STRIPE_SECRET_KEY; });

    it("Worker wskazuje subskrypcję: DELETE w Stripe ze skutkiem natychmiastowym, 200", async () => {
      fetchMock.mockResolvedValueOnce(zWorkera()).mockResolvedValueOnce(new Response(JSON.stringify({ status: "canceled" }), { status: 200 }));
      const res = await POST(zwrot());
      expect(res.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      const [adres, opcje] = fetchMock.mock.calls[1];
      expect(String(adres)).toBe("https://api.stripe.com/v1/subscriptions/sub_123");
      expect(opcje.method).toBe("DELETE");
    });

    it("subskrypcja już anulowana (ponowiona dostawa) liczy się jako sukces", async () => {
      fetchMock.mockResolvedValueOnce(zWorkera())
        .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: "already canceled" } }), { status: 400 }))
        .mockResolvedValueOnce(new Response(JSON.stringify({ id: "sub_123", status: "canceled" }), { status: 200 }));
      const res = await POST(zwrot());
      expect(res.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    it("Stripe odmawia, a subskrypcja nadal aktywna: 502, żeby Stripe ponowił dostawę", async () => {
      fetchMock.mockResolvedValueOnce(zWorkera())
        .mockResolvedValueOnce(new Response("{}", { status: 500 }))
        .mockResolvedValueOnce(new Response(JSON.stringify({ status: "active" }), { status: 200 }));
      const res = await POST(zwrot());
      expect(res.status).toBe(502);
    });

    it("zwrot bez wskazania subskrypcji (częściowy, LexArena, sprawa) nie woła Stripe", async () => {
      fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));
      const res = await POST(zwrot());
      expect(res.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  it("zdarzenie nieobsługiwane nie trafia do Workera", async () => {
    const res = await POST(zadanie({ id: "evt_y", type: "customer.created", data: { object: {} } }));
    expect((await res.json()).handled).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sesja zamówienia produktu (abonament, LexArena, VIP) idzie do Workera bez kontroli cennika pakietów", async () => {
    const res = await POST(zadanie(sesja({ amount_total: 4900, currency: "eur", metadata: { zamowienieId: "z-1", produktId: "b2b-starter" } })));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).type).toBe("checkout.session.completed");
  });

  it("nieudane przekazanie zamówienia produktu: 502, żeby Stripe ponowił dostawę", async () => {
    fetchMock.mockResolvedValue(new Response("błąd", { status: 500 }));
    vi.useFakeTimers();
    const wynik = POST(zadanie(sesja({ metadata: { zamowienieId: "z-2" } })));
    await vi.runAllTimersAsync();
    const res = await wynik;
    vi.useRealTimers();
    expect(res.status).toBe(502);
  });

  it.each(["invoice.paid", "invoice.payment_failed", "customer.subscription.updated", "customer.subscription.deleted"])(
    "zdarzenie abonamentu %s jest przekazywane do Workera", async (typ) => {
      const res = await POST(zadanie({ id: "evt_a", type: typ, data: { object: { id: "obj_1", subscription: "sub_1" } } }));
      expect(res.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(JSON.parse(fetchMock.mock.calls[0][1].body).type).toBe(typ);
    },
  );

  it("sesja pakietu z kreatora nadal podlega kontroli ceny po dodaniu zamówień produktów", async () => {
    const res = await POST(zadanie(sesja({ metadata: { caseId: SPRAWA, planId: "pro", addons: "" }, amount_total: 100 })));
    expect((await res.json()).powod).toBe("kwota_niezgodna");
  });

  it("stary podpis (odtworzone zdarzenie) jest odrzucany", async () => {
    const cialo = JSON.stringify(sesja());
    const stary = generateStripeSignatureForTest(cialo, SEKRET, Math.floor(Date.now() / 1000) - 3600);
    const res = await POST(new NextRequest("https://e-kancelaria.app/api/stripe/webhook", {
      method: "POST",
      body: cialo,
      headers: { "stripe-signature": stary },
    }));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
