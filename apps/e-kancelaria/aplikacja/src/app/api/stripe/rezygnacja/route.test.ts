// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

interface Wywolanie { adres: string; opcje?: RequestInit }
let wywolania: Wywolanie[];
let subskrypcjaWorkera: Response;
let odpowiedzStripe: Response;

beforeEach(() => {
  wywolania = [];
  subskrypcjaWorkera = new Response(JSON.stringify({ ok: true, subskrypcja: "sub_123", abonamentId: "a-1" }), { status: 200 });
  odpowiedzStripe = new Response(JSON.stringify({ id: "sub_123", cancel_at_period_end: true, current_period_end: 1_793_000_000 }), { status: 200 });
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_klucz");
  vi.stubEnv("WORKER_SECRET", "sekret-workera-testowy");
  vi.stubEnv("WORKER_URL", "https://worker.test");
  vi.stubGlobal("fetch", vi.fn(async (adres: string, opcje?: RequestInit) => {
    wywolania.push({ adres, opcje });
    if (adres.startsWith("https://api.stripe.com/")) return odpowiedzStripe.clone();
    if (adres.includes("/internal/abonament/stripe")) return subskrypcjaWorkera.clone();
    return new Response(JSON.stringify({ ok: true, zapisano: true }), { status: 200 });
  }));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const zadanie = (ciasteczko?: string) => POST(new NextRequest("https://e-kancelaria.app/api/stripe/rezygnacja", {
  method: "POST", headers: ciasteczko ? { cookie: `ek_session=${ciasteczko}` } : {},
}));

describe("POST /api/stripe/rezygnacja", () => {
  it("bez sesji: 401 i żadnych wywołań", async () => {
    expect((await zadanie()).status).toBe(401);
    expect(wywolania).toHaveLength(0);
  });

  it("ustawia cancel_at_period_end na subskrypcji wskazanej przez Workera i zapisuje rezygnację z końcem okresu", async () => {
    const odp = await zadanie("jwt-uzytkownika");
    expect(odp.status).toBe(200);
    expect(await odp.json()).toEqual({ ok: true, koniecOkresu: 1_793_000_000 });
    const [wskazanie, stripe, zapis] = wywolania;
    expect(wskazanie.adres).toBe("https://worker.test/internal/abonament/stripe");
    expect(wskazanie.opcje?.headers).toMatchObject({ "X-Worker-Secret": "sekret-workera-testowy", Cookie: "ek_session=jwt-uzytkownika" });
    expect(stripe.adres).toBe("https://api.stripe.com/v1/subscriptions/sub_123");
    expect(stripe.opcje?.method).toBe("POST");
    expect(new URLSearchParams(String(stripe.opcje?.body)).get("cancel_at_period_end")).toBe("true");
    expect(zapis.adres).toBe("https://worker.test/abonament/rezygnacja");
    expect(JSON.parse(String(zapis.opcje?.body))).toEqual({ koniecOkresu: 1_793_000_000 });
  });

  it("koniec okresu z pozycji subskrypcji (nowy format Stripe)", async () => {
    odpowiedzStripe = new Response(JSON.stringify({ items: { data: [{ current_period_end: 1_794_000_000 }] } }), { status: 200 });
    expect(await (await zadanie("jwt")).json()).toEqual({ ok: true, koniecOkresu: 1_794_000_000 });
  });

  it("plan konta: Worker wskazuje subskrypcję planu (rodzaj=konto) i zapisuje rezygnację z planu", async () => {
    const odp = await POST(new NextRequest("https://e-kancelaria.app/api/stripe/rezygnacja", {
      method: "POST", headers: { cookie: "ek_session=jwt", "Content-Type": "application/json" }, body: JSON.stringify({ rodzaj: "konto" }),
    }));
    expect(odp.status).toBe(200);
    const [wskazanie, , zapis] = wywolania;
    expect(wskazanie.adres).toBe("https://worker.test/internal/abonament/stripe?rodzaj=konto");
    expect(zapis.adres).toBe("https://worker.test/abonament/rezygnacja?rodzaj=konto");
  });

  it("brak aktywnego abonamentu po stronie Workera: 404, Stripe nie jest wołany", async () => {
    subskrypcjaWorkera = new Response(JSON.stringify({ error: "Brak aktywnego abonamentu." }), { status: 404 });
    expect((await zadanie("jwt")).status).toBe(404);
    expect(wywolania.filter((w) => w.adres.startsWith("https://api.stripe.com/"))).toHaveLength(0);
  });

  it("odmowa Stripe: 502 i brak zapisu rezygnacji w Workerze", async () => {
    odpowiedzStripe = new Response(JSON.stringify({ error: { message: "No such subscription" } }), { status: 404 });
    expect((await zadanie("jwt")).status).toBe(502);
    expect(wywolania.some((w) => w.adres.endsWith("/abonament/rezygnacja"))).toBe(false);
  });
});
