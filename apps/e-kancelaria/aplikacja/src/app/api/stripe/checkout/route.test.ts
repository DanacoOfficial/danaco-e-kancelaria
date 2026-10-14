import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const SPRAWA = "6f1c2a8e-3b4d-4c5e-9f60-718293a4b5c6";

function zadanie(cialo: Record<string, unknown>): NextRequest {
  return new NextRequest("https://e-kancelaria.app/api/stripe/checkout", {
    method: "POST",
    body: JSON.stringify(cialo),
    headers: { "Content-Type": "application/json" },
  });
}

const POPRAWNE = {
  email: "klient@example.com",
  category: "windykacja",
  // Cennik netto 149 zł + VAT 23% = 183,27 zł brutto (decyzja właściciela z 10.10.2026).
  amount: 18327,
  planId: "basic",
  caseId: SPRAWA,
  accessToken: "a".repeat(64),
};

describe("checkout — kontrola po stronie serwera", () => {
  const fetchMock = vi.fn();
  let stanSprawy = "pending";

  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = "sk_test_etap3";
    process.env.WORKER_SECRET = "sekret-testowy";
    stanSprawy = "pending";
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (adres: string) => {
      if (String(adres).includes("/internal/checkout/verify-case")) {
        return new Response(JSON.stringify({ ok: true, status: stanSprawy, dokupienie: null }), { status: 200 });
      }
      return new Response(JSON.stringify({ url: "https://checkout.stripe.com/c/pay/test" }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("tworzy sesję z identyfikatorem sprawy także w metadanych płatności", async () => {
    const res = await POST(zadanie(POPRAWNE));
    expect(res.status).toBe(200);
    const weryfikacja = fetchMock.mock.calls.find(([a]) => String(a).includes("/internal/checkout/verify-case"));
    expect(JSON.parse(weryfikacja![1].body)).toEqual({
      caseId: SPRAWA, email: POPRAWNE.email, accessToken: POPRAWNE.accessToken,
    });
    expect(weryfikacja![1].headers["X-Worker-Secret"]).toBe("sekret-testowy");
    const wywolanieStripe = fetchMock.mock.calls.find(([a]) => String(a).includes("api.stripe.com"));
    const parametry = new URLSearchParams(wywolanieStripe![1].body);
    expect(parametry.get("metadata[caseId]")).toBe(SPRAWA);
    expect(parametry.get("payment_intent_data[metadata][caseId]")).toBe(SPRAWA);
    expect(parametry.get("line_items[0][price_data][unit_amount]")).toBe("18327");
    expect(parametry.get("line_items[0][price_data][product_data][name]")).toContain("Sprawdź sytuację");
    expect(parametry.get("line_items[0][price_data][product_data][description]"))
      .toContain("Cena netto 149,00 zł + VAT 23% 34,27 zł = 183,27 zł brutto");
  });

  it("odrzuca samą cenę netto: kasa pobiera cenę brutto z podsumowania", async () => {
    const res = await POST(zadanie({ ...POPRAWNE, amount: 14900 }));
    expect(res.status).toBe(409);
    expect(fetchMock.mock.calls.some(([a]) => String(a).includes("api.stripe.com"))).toBe(false);
  });

  it("zapisuje w lejku powstanie sesji kasy (z sekretem serwera, bez zgody na cookies)", async () => {
    process.env.WORKER_SECRET = "sekret-testowy";
    const res = await POST(zadanie(POPRAWNE));
    expect(res.status).toBe(200);
    const pomiar = fetchMock.mock.calls.find(([a]) => String(a).endsWith("/track"));
    expect(pomiar).toBeDefined();
    expect(pomiar![1].headers["X-Worker-Secret"]).toBe("sekret-testowy");
    expect(JSON.parse(pomiar![1].body)).toEqual({
      event: "checkout_session_created", sid: SPRAWA, props: { planId: "basic", kwotaZl: 149 },
    });
  });

  it("nieudany zapis pomiaru nie blokuje przejścia do kasy", async () => {
    process.env.WORKER_SECRET = "sekret-testowy";
    fetchMock.mockImplementation(async (adres: string) => {
      if (String(adres).endsWith("/track")) throw new Error("Worker niedostępny");
      if (String(adres).includes("/internal/checkout/verify-case")) {
        return new Response(JSON.stringify({ ok: true, status: "pending", dokupienie: null }), { status: 200 });
      }
      return new Response(JSON.stringify({ url: "https://checkout.stripe.com/c/pay/test" }), { status: 200 });
    });
    const res = await POST(zadanie(POPRAWNE));
    expect(res.status).toBe(200);
    expect((await res.json()).url).toContain("checkout.stripe.com");
  });

  it("odrzuca sprawę już opłaconą", async () => {
    stanSprawy = "paid";
    const res = await POST(zadanie(POPRAWNE));
    expect(res.status).toBe(409);
    expect(fetchMock.mock.calls.some(([a]) => String(a).includes("api.stripe.com"))).toBe(false);
  });

  it("odrzuca dokupienie (Lex Boost 99 zł) dla sprawy z kreatora — taniej niż pakiet basic", async () => {
    const res = await POST(zadanie({ ...POPRAWNE, planId: "lex-boost", amount: 12177 }));
    expect(res.status).toBe(409);
    expect(fetchMock.mock.calls.some(([a]) => String(a).includes("api.stripe.com"))).toBe(false);
  });

  it("sprawa dokupienia: tylko jej produkt", async () => {
    fetchMock.mockImplementation(async (adres: string) => {
      if (String(adres).includes("/internal/checkout/verify-case")) {
        return new Response(JSON.stringify({ ok: true, status: "pending", dokupienie: "lex-boost" }), { status: 200 });
      }
      return new Response(JSON.stringify({ url: "https://checkout.stripe.com/c/pay/test" }), { status: 200 });
    });
    expect((await POST(zadanie({ ...POPRAWNE, planId: "lex-boost", amount: 12177 }))).status).toBe(200);
    expect((await POST(zadanie(POPRAWNE))).status).toBe(409);
  });

  it("odrzuca dodatek spoza cennika (obejście ceny przez dodatki)", async () => {
    const res = await POST(zadanie({ ...POPRAWNE, addons: ["lex-boost-plus"] }));
    expect(res.status).toBe(400);
  });

  it("odrzuca kwotę inną niż w cenniku", async () => {
    const res = await POST(zadanie({ ...POPRAWNE, amount: 100 }));
    expect(res.status).toBe(409);
  });

  it("wymaga identyfikatora sprawy", async () => {
    const { caseId: _pominiety, ...bezSprawy } = POPRAWNE;
    void _pominiety;
    const res = await POST(zadanie(bezSprawy));
    expect(res.status).toBe(400);
  });

  it("nie tworzy sesji, gdy Worker nie potrafi potwierdzić właściciela sprawy", async () => {
    fetchMock.mockImplementation(async (adres: string) => {
      if (String(adres).includes("/internal/checkout/verify-case")) {
        return new Response(JSON.stringify({ error: "niedostępny" }), { status: 503 });
      }
      return new Response(JSON.stringify({ url: "https://checkout.stripe.com/c/pay/test" }), { status: 200 });
    });
    const res = await POST(zadanie(POPRAWNE));
    expect(res.status).toBe(503);
    expect(fetchMock.mock.calls.some(([a]) => String(a).includes("api.stripe.com"))).toBe(false);
  });

  it("odrzuca checkout, gdy brakuje sekretu do prywatnej weryfikacji Workera", async () => {
    delete process.env.WORKER_SECRET;
    const res = await POST(zadanie(POPRAWNE));
    expect(res.status).toBe(503);
    expect(fetchMock.mock.calls.some(([a]) => String(a).includes("api.stripe.com"))).toBe(false);
  });
  it("odrzuca jednoczesny zakup Lex Boost i Lex Boost+ (ARCH-02)", async () => {
    const res = await POST(zadanie({ ...POPRAWNE, planId: "standard", amount: 73431, addons: ["lex-boost", "lex-boost-plus"] }));
    expect(res.status).toBe(400);
    expect(fetchMock.mock.calls.some(([a]) => String(a).includes("api.stripe.com"))).toBe(false);
  });

  it("ponowienie tego samego zakupu niesie ten sam klucz idempotencji, inny pakiet — inny (PŁ-01)", async () => {
    await POST(zadanie(POPRAWNE));
    await POST(zadanie(POPRAWNE));
    await POST(zadanie({ ...POPRAWNE, planId: "standard", amount: 36777 }));
    const klucze = fetchMock.mock.calls
      .filter(([a]) => String(a).includes("api.stripe.com"))
      .map(([, opcje]) => opcje.headers["Idempotency-Key"] as string);
    expect(klucze).toHaveLength(3);
    expect(klucze[0]).toMatch(/^ek-sprawa-[0-9a-f]{48}$/);
    expect(klucze[1]).toBe(klucze[0]);
    expect(klucze[2]).not.toBe(klucze[0]);
  });
});
