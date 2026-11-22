// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { parseSignatureHeader, verifyStripeSignature } from "../src/lib/stripe-signature";
import { MISSING_DESCRIPTION, withDefaultDescription } from "../src/lib/analysis-input";
import { isForeignPurchase } from "../src/routes/stripe-webhook";
import { mockFetch, bazaD1, dodajSprawe, kontekst, podpisHmac, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";

afterEach(() => vi.unstubAllGlobals());

const SECRET = "whsec_testowy_sekret_workera";

// Podpis liczony w teście niezależnie od kodu Workera (node:crypto), dokładnie jak robi to Stripe.
function stripeHeader(body: string, secret = SECRET, t = Math.floor(Date.now() / 1000)): string {
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`, "utf8").digest("hex")}`;
}

async function post(path: string, body: string, headers: Record<string, string>, db: BazaTestowa, env = srodowisko(db, { STRIPE_WEBHOOK_SECRET_WORKER: SECRET })) {
  const ctx = kontekst();
  const res = await worker.fetch(new Request(`https://api.e-kancelaria.app${path}`, {
    method: "POST", body, headers: { "cf-connecting-ip": "192.0.2.77", ...headers },
  }), env, ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
  return res;
}

const paidSession = (eventId: string, caseId: string, extra: Record<string, unknown> = {}) => JSON.stringify({
  id: eventId,
  type: "checkout.session.completed",
  data: { object: {
    id: `cs_${eventId}`, payment_status: "paid", amount_total: 49_077, currency: "pln",
    customer_email: "klient@example.com", metadata: { caseId, planId: "pro", serwis: "e-kancelaria" }, ...extra,
  } },
});

describe("Stripe-Signature: wektor testowy (HMAC-SHA256, tolerancja 300 s)", () => {
  const body = '{"id":"evt_wektor","type":"checkout.session.completed"}';
  const t = 1_792_000_000;
  const header = stripeHeader(body, SECRET, t);

  it("podpis policzony w teście jest przyjmowany", async () => {
    expect(await verifyStripeSignature(body, header, SECRET, t)).toBe("ok");
  });

  it("sekret zakończony nowym wierszem (plik z wrangler secret put) nie psuje weryfikacji", async () => {
    expect(await verifyStripeSignature(body, header, `${SECRET}\n`, t)).toBe("ok");
  });

  it("granica tolerancji: 300 s przyjęte, 301 s odrzucone (w obie strony)", async () => {
    expect(await verifyStripeSignature(body, header, SECRET, t + 300)).toBe("ok");
    expect(await verifyStripeSignature(body, header, SECRET, t + 301)).toBe("expired");
    expect(await verifyStripeSignature(body, header, SECRET, t - 301)).toBe("expired");
  });

  it("zmienione ciało, inny sekret, brak nagłówka i brak sekretu są odrzucane", async () => {
    expect(await verifyStripeSignature(body.replace("wektor", "inny"), header, SECRET, t)).toBe("mismatch");
    expect(await verifyStripeSignature(body, header, "whsec_inny", t)).toBe("mismatch");
    expect(await verifyStripeSignature(body, null, SECRET, t)).toBe("missing_header");
    expect(await verifyStripeSignature(body, "v1=abc", SECRET, t)).toBe("bad_header");
    expect(await verifyStripeSignature(body, header, "", t)).toBe("missing_secret");
  });

  it("rotacja sekretu: wystarczy zgodność jednego z kilku podpisów v1", async () => {
    const stary = createHmac("sha256", "whsec_stary").update(`${t}.${body}`).digest("hex");
    const wiele = `${header},v1=${stary},v0=${"0".repeat(64)}`;
    expect(parseSignatureHeader(wiele)?.v1).toHaveLength(2);
    expect(await verifyStripeSignature(body, wiele, SECRET, t)).toBe("ok");
    expect(await verifyStripeSignature(body, wiele, "whsec_stary", t)).toBe("ok");
  });
});

describe("POST /stripe/webhook (D12: Stripe wprost do Workera)", () => {
  it("bez podpisu 400, zły podpis 400, brak STRIPE_WEBHOOK_SECRET_WORKER 500", async () => {
    const db = bazaD1();
    const body = paidSession("evt_a", "brak");
    expect((await post("/stripe/webhook", body, {}, db)).status).toBe(400);
    expect((await post("/stripe/webhook", body, { "Stripe-Signature": stripeHeader(body, "whsec_zly") }, db)).status).toBe(400);
    const bezSekretu = await post("/stripe/webhook", body, { "Stripe-Signature": stripeHeader(body) }, db, srodowisko(db));
    expect(bezSekretu.status).toBe(500);
  });

  it("opłacona sesja: sprawa opłacona, zlecenie analizy z domyślnym opisem, zdarzenie zapisane do idempotencji", async () => {
    const db = bazaD1();
    const sprawa = dodajSprawe(db);
    const wywolania = mockFetch();
    const body = paidSession("evt_oplata_1", sprawa);
    const res = await post("/stripe/webhook", body, { "Stripe-Signature": stripeHeader(body) }, db);
    expect(res.status).toBe(200);
    const row = db.surowa.prepare("SELECT status, plan, stripe_session_id FROM cases WHERE id = ?").get(sprawa) as Record<string, unknown>;
    expect(row).toMatchObject({ status: "analyzing", plan: "pro", stripe_session_id: "cs_evt_oplata_1" });
    const zlecenia = wywolania.filter((w) => w.adres === "https://proxy.test/engine/zlec");
    expect(zlecenia).toHaveLength(1);
    expect(JSON.parse(zlecenia[0].cialo).odpowiedzi).toMatchObject({ opis: MISSING_DESCRIPTION });
    const zapis = db.surowa.prepare("SELECT typ, sprawa_id FROM stripe_zdarzenia WHERE id = ?").get("evt_oplata_1");
    expect(zapis).toEqual({ typ: "checkout.session.completed", sprawa_id: sprawa });
  });

  it("to samo zdarzenie z witryny (POST /webhook) po drodze wprost: powtórka bez drugiej analizy", async () => {
    const db = bazaD1();
    const sprawa = dodajSprawe(db);
    const wywolania = mockFetch();
    const body = paidSession("evt_dwie_drogi", sprawa);
    expect((await post("/stripe/webhook", body, { "Stripe-Signature": stripeHeader(body) }, db)).status).toBe(200);
    const t = String(Math.floor(Date.now() / 1000));
    const zWitryny = await post("/webhook", body, { "X-Worker-Timestamp": t, "X-Worker-Signature": podpisHmac(SEKRET_WORKERA, t, body) }, db);
    expect(await zWitryny.json()).toMatchObject({ ok: true, powtorka: true });
    const ponownieStripe = await post("/stripe/webhook", body, { "Stripe-Signature": stripeHeader(body) }, db);
    expect(await ponownieStripe.json()).toMatchObject({ powtorka: true });
    expect(wywolania.filter((w) => w.adres === "https://proxy.test/engine/zlec")).toHaveLength(1);
  });

  it("kwota spoza cennika: bez analizy (ta sama kontrola co w drodze przez witrynę)", async () => {
    const db = bazaD1();
    const sprawa = dodajSprawe(db);
    const wywolania = mockFetch();
    const body = paidSession("evt_zla_kwota", sprawa, { amount_total: 100 });
    const res = await post("/stripe/webhook", body, { "Stripe-Signature": stripeHeader(body) }, db);
    expect(await res.json()).toMatchObject({ pominiete: true, powod: "kwota_niezgodna" });
    expect(wywolania.filter((w) => w.adres === "https://proxy.test/engine/zlec")).toHaveLength(0);
  });

  it("sesja innego serwisu na wspólnym koncie (bez caseId i zamowienieId): 200 bez obsługi", async () => {
    const db = bazaD1();
    const body = JSON.stringify({ id: "evt_obca", type: "checkout.session.completed", data: { object: { id: "cs_obca", metadata: {} } } });
    const res = await post("/stripe/webhook", body, { "Stripe-Signature": stripeHeader(body) }, db);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ handled: false, powod: "obca_sesja" });
    expect(isForeignPurchase(JSON.parse(body))).toBe(true);
    expect(isForeignPurchase({ type: "checkout.session.expired", data: { object: {} } })).toBe(false);
  });

  it("zdarzenie spoza obsługiwanych typów: 200", async () => {
    const db = bazaD1();
    const body = JSON.stringify({ id: "evt_inny", type: "payment_intent.created", data: { object: {} } });
    expect((await post("/stripe/webhook", body, { "Stripe-Signature": stripeHeader(body) }, db)).status).toBe(200);
  });
});

describe("Domyślny opis sprawy dla engine", () => {
  it("pusty albo brakujący opis dostaje tekst domyślny, podany zostaje bez zmian", () => {
    expect(withDefaultDescription({}).opis).toBe(MISSING_DESCRIPTION);
    expect(withDefaultDescription({ opis: "   " }).opis).toBe(MISSING_DESCRIPTION);
    expect(withDefaultDescription({ opis: "Pozew o zapłatę" }).opis).toBe("Pozew o zapłatę");
  });
});
