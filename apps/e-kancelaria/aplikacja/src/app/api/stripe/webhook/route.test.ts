// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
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
        amount_total: 18327,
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

  it("kwota brutto (netto + VAT 23%) jest zgodna; dawna kwota netto tylko dla sesji utworzonej do granicy wydania, inna — nie", async () => {
    const granica = 1_791_668_260;
    expect((await (await POST(zadanie(sesja({ amount_total: 18327 })))).json()).powod).toBeUndefined();
    expect((await (await POST(zadanie(sesja({ amount_total: 14900, created: granica })))).json()).powod).toBeUndefined();
    expect((await (await POST(zadanie(sesja({ amount_total: 14900, created: granica + 1 })))).json()).powod).toBe("kwota_niezgodna");
    expect((await (await POST(zadanie(sesja({ amount_total: 14900 })))).json()).powod).toBe("kwota_niezgodna");
    expect((await (await POST(zadanie(sesja({ amount_total: 18300, created: granica })))).json()).powod).toBe("kwota_niezgodna");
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
    interface Swiat {
      worker?: Record<string, unknown>;
      subskrypcja?: Record<string, unknown> | number;
      platnosciFaktur?: Record<string, unknown> | number;
      faktura?: Record<string, unknown> | number;
      usun?: number;
      stanPoOdmowie?: string;
    }
    const NASZA = { id: "sub_123", status: "active", customer: "cus_1", metadata: { serwis: "e-kancelaria" } };
    const zwrot = (obciazenie: Record<string, unknown> = { invoice: "in_1" }) => zadanie({
      id: "evt_z", type: "charge.refunded",
      data: { object: { id: "ch_z", refunded: true, customer: "cus_1", ...obciazenie } },
    });
    const odp = (v: Record<string, unknown> | number | undefined, domyslna: Record<string, unknown>) =>
      typeof v === "number" ? new Response("{}", { status: v }) : Response.json(v ?? domyslna);
    let usuniecia: number;

    function swiat(w: Swiat = {}) {
      usuniecia = 0;
      fetchMock.mockImplementation(async (adres: string, opcje?: RequestInit) => {
        const a = String(adres);
        if (a.endsWith("/webhook")) return Response.json(w.worker ?? { ok: true, anulujSubskrypcje: "sub_123" });
        if (a === "https://api.stripe.com/v1/subscriptions/sub_123" && opcje?.method === "DELETE") {
          usuniecia += 1;
          return w.usun ? new Response("{}", { status: w.usun }) : Response.json({ status: "canceled" });
        }
        if (a === "https://api.stripe.com/v1/subscriptions/sub_123") {
          if (usuniecia > 0 && w.stanPoOdmowie) return Response.json({ ...NASZA, status: w.stanPoOdmowie });
          return odp(w.subskrypcja, NASZA);
        }
        if (a.startsWith("https://api.stripe.com/v1/invoice_payments")) return odp(w.platnosciFaktur, { data: [{ invoice: "in_1" }] });
        if (a === "https://api.stripe.com/v1/invoices/in_1") return odp(w.faktura, { id: "in_1", subscription: "sub_123" });
        throw new Error(`nieoczekiwany adres ${a}`);
      });
    }

    beforeEach(() => { process.env.STRIPE_SECRET_KEY = "sk_test_mock"; });
    afterEach(() => { delete process.env.STRIPE_SECRET_KEY; });

    it("zwrot płatności z faktury tej subskrypcji: DELETE w Stripe ze skutkiem natychmiastowym, 200", async () => {
      swiat();
      const res = await POST(zwrot());
      expect(res.status).toBe(200);
      expect(usuniecia).toBe(1);
    });

    it("powiązanie przez invoice_payments (API bez pola invoice w obciążeniu) i fakturę w nowym kształcie", async () => {
      swiat({ faktura: { id: "in_1", parent: { subscription_details: { subscription: "sub_123" } } } });
      const res = await POST(zwrot({ payment_intent: "pi_1" }));
      expect(res.status).toBe(200);
      expect(usuniecia).toBe(1);
    });

    it("zwrot niezwiązanej płatności tego samego klienta nie anuluje subskrypcji (PŁ-06)", async () => {
      swiat({ platnosciFaktur: { data: [] } });
      const res = await POST(zwrot({ payment_intent: "pi_obcy", metadata: { serwis: "inny-serwis" } }));
      expect(res.status).toBe(200);
      expect((await res.json()).anulowanie).toBe("wstrzymane");
      expect(usuniecia).toBe(0);
      const alert = fetchMock.mock.calls.map(([, o]) => (o as RequestInit | undefined)?.body).find((b) => String(b).includes("anulowanie_wstrzymane"));
      expect(alert).toBeDefined();
    });

    it("faktura innej subskrypcji albo subskrypcja innego serwisu: bez anulowania", async () => {
      swiat({ faktura: { id: "in_1", subscription: "sub_inna" } });
      await POST(zwrot());
      swiat({ subskrypcja: { ...NASZA, metadata: { serwis: "inny" } } });
      await POST(zwrot());
      swiat({ subskrypcja: { ...NASZA, customer: "cus_2" } });
      await POST(zwrot());
      expect(usuniecia).toBe(0);
    });

    it("subskrypcja już anulowana (ponowiona dostawa) liczy się jako sukces", async () => {
      swiat({ usun: 400, stanPoOdmowie: "canceled" });
      const res = await POST(zwrot());
      expect(res.status).toBe(200);
    });

    it("Stripe odmawia, a subskrypcja nadal aktywna: 502, żeby Stripe ponowił dostawę", async () => {
      swiat({ usun: 500, stanPoOdmowie: "active" });
      expect((await POST(zwrot())).status).toBe(502);
    });

    it("awaria Stripe przy sprawdzaniu powiązania: 502 bez anulowania", async () => {
      swiat({ subskrypcja: 503 });
      expect((await POST(zwrot())).status).toBe(502);
      expect(usuniecia).toBe(0);
    });

    it("zwrot bez wskazania subskrypcji (częściowy, LexArena, sprawa) nie woła Stripe", async () => {
      swiat({ worker: { ok: true } });
      const res = await POST(zwrot());
      expect(res.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe("druga opłacona sesja zamówienia: anulowanie nadmiarowej subskrypcji (PŁ-01)", () => {
    const zakup = (subskrypcja: string | null = "sub_drugi") => zadanie(sesja({
      amount_total: 4900, subscription: subskrypcja, metadata: { zamowienieId: "z-9", produktId: "b2b-starter" },
    }));
    let usuniecia: string[];
    function swiat(worker: Record<string, unknown>, usun = 200, stanPoOdmowie = "active") {
      usuniecia = [];
      fetchMock.mockImplementation(async (adres: string, opcje?: RequestInit) => {
        const a = String(adres);
        if (a.endsWith("/webhook")) return Response.json(worker);
        if (opcje?.method === "DELETE") { usuniecia.push(a); return new Response("{}", { status: usun }); }
        if (a.startsWith("https://api.stripe.com/v1/subscriptions/")) return Response.json({ status: stanPoOdmowie });
        throw new Error(`nieoczekiwany adres ${a}`);
      });
    }
    beforeEach(() => { process.env.STRIPE_SECRET_KEY = "sk_test_mock"; });
    afterEach(() => { delete process.env.STRIPE_SECRET_KEY; });

    it("Worker wskazuje subskrypcję tej sesji: DELETE w Stripe i 200", async () => {
      swiat({ ok: true, pominiete: true, anulujSubskrypcje: "sub_drugi" });
      const res = await POST(zakup());
      expect(res.status).toBe(200);
      expect(usuniecia).toEqual(["https://api.stripe.com/v1/subscriptions/sub_drugi"]);
    });

    it("Stripe nie anulował, subskrypcja aktywna: 502, żeby Stripe ponowił dostawę", async () => {
      swiat({ ok: true, pominiete: true, anulujSubskrypcje: "sub_drugi" }, 500, "active");
      expect((await POST(zakup())).status).toBe(502);
    });

    it("subskrypcja spoza sesji albo brak wskazania: bez anulowania", async () => {
      swiat({ ok: true, pominiete: true, anulujSubskrypcje: "sub_obcy" });
      expect((await POST(zakup())).status).toBe(200);
      swiat({ ok: true });
      expect((await POST(zakup())).status).toBe(200);
      expect(usuniecia).toEqual([]);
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
