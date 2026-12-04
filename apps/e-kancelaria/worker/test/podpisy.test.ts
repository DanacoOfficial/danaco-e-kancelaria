// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { zlecEngineCli, wywolajEngineCli, trybEngine } from "../src/lib/engine-cli";
import {
  mockFetch, bazaD1, dodajSprawe, kontekst, podpisHmac, SEKRET_PROXY, SEKRET_WORKERA, srodowisko,
} from "./mocks";

afterEach(() => vi.unstubAllGlobals());

/**
 * Wektor wspólny z testem proxy (services/e-kancelaria/analysis-proxy/test_analysis_proxy.py): ta sama
 * wartość musi wyjść w TypeScript i w Pythonie, inaczej proxy odrzuci zlecenia.
 */
const WEKTOR = {
  sekret: "sekret-testowy",
  znacznik: "1700000000",
  cialo: '{"sprawa_id":"abc","kategoria":"windykacja"}',
  podpis: "baa4fb5b65811a918f19ac648dd8ffc8a33b67a1ad9cb5d4f27500dabe1a36d8",
};

async function webhook(cialo: string, naglowki: Record<string, string>, env = srodowisko(bazaD1())) {
  const ctx = kontekst();
  const odp = await worker.fetch(new Request("https://api.e-kancelaria.app/webhook", {
    method: "POST", body: cialo, headers: { "cf-connecting-ip": "192.0.2.10", ...naglowki },
  }), env, ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
  return odp;
}

function podpisane(cialo: string, sekret = SEKRET_WORKERA, znacznik = String(Math.floor(Date.now() / 1000))) {
  return { "X-Worker-Timestamp": znacznik, "X-Worker-Signature": podpisHmac(sekret, znacznik, cialo) };
}

describe("Podpis HMAC: wektor wspólny Worker ↔ proxy", () => {
  it("node:crypto daje podpis z wektora (ten sam schemat co analysis_proxy.py)", () => {
    expect(podpisHmac(WEKTOR.sekret, WEKTOR.znacznik, WEKTOR.cialo)).toBe(WEKTOR.podpis);
  });
});

describe("POST /webhook (zdarzenie Stripe przekazane przez Next z podpisem HMAC)", () => {
  const zdarzenie = (sesja: string, sprawa: string) => JSON.stringify({
    type: "checkout.session.completed",
    data: { object: {
      id: sesja, payment_status: "paid", amount_total: 49_077, currency: "pln",
      customer_email: "Klient@Example.com", metadata: { caseId: sprawa, planId: "pro" },
    } },
  });

  it("bez nagłówków podpisu zwraca 401", async () => {
    expect((await webhook("{}", {})).status).toBe(401);
  });

  it("zły podpis zwraca 401", async () => {
    const cialo = JSON.stringify({ type: "ping" });
    expect((await webhook(cialo, podpisane(cialo, "inny-sekret"))).status).toBe(401);
  });

  it("podpis sprzed ponad 5 minut zwraca 401 (ochrona przed powtórką)", async () => {
    const cialo = JSON.stringify({ type: "ping" });
    const stary = String(Math.floor(Date.now() / 1000) - 301);
    expect((await webhook(cialo, podpisane(cialo, SEKRET_WORKERA, stary))).status).toBe(401);
  });

  it("zmienione ciało przy starym podpisie zwraca 401", async () => {
    const naglowki = podpisane(JSON.stringify({ type: "ping" }));
    expect((await webhook(JSON.stringify({ type: "pong" }), naglowki)).status).toBe(401);
  });

  it("brak WORKER_SECRET w środowisku odrzuca każde zdarzenie", async () => {
    const cialo = JSON.stringify({ type: "ping" });
    const env = srodowisko(bazaD1(), { WORKER_SECRET: "" });
    expect((await webhook(cialo, podpisane(cialo, ""), env)).status).toBe(401);
  });

  it("poprawny podpis i zdarzenie innego typu: 200 bez zmian w bazie", async () => {
    const cialo = JSON.stringify({ type: "payment_intent.created", data: { object: {} } });
    expect((await webhook(cialo, podpisane(cialo))).status).toBe(200);
  });

  it("poprawny podpis i niepoprawny JSON: 400", async () => {
    expect((await webhook("{nie-json", podpisane("{nie-json"))).status).toBe(400);
  });

  it("opłacenie: sprawa paid → zlecenie do proxy, konto klienta i poczta w dzienniku", async () => {
    const db = bazaD1();
    const sprawa = dodajSprawe(db);
    const wywolania = mockFetch();
    const cialo = zdarzenie("cs_test_1", sprawa);
    const odp = await webhook(cialo, podpisane(cialo), srodowisko(db));
    expect(odp.status).toBe(200);

    const wiersz = db.surowa.prepare("SELECT status, plan, stripe_session_id, user_id FROM cases WHERE id = ?").get(sprawa) as Record<string, unknown>;
    // Zlecenie przyjęte przez proxy (202) zostawia sprawę w analyzing do oddzwonienia.
    expect(wiersz).toMatchObject({ status: "analyzing", plan: "pro", stripe_session_id: "cs_test_1" });
    const uzytkownik = db.surowa.prepare("SELECT id, paid_cases_count FROM users WHERE email = ?").get("klient@example.com") as Record<string, unknown>;
    expect(uzytkownik.paid_cases_count).toBe(1);
    expect(wiersz.user_id).toBe(uzytkownik.id);

    const zlecenia = wywolania.filter((w) => w.adres === "https://proxy.test/engine/zlec");
    expect(zlecenia).toHaveLength(1);
    const z = zlecenia[0];
    expect(z.naglowki.get("X-Worker-Signature"))
      .toBe(podpisHmac(SEKRET_PROXY, z.naglowki.get("X-Worker-Timestamp")!, z.cialo));
    expect(JSON.parse(z.cialo)).toMatchObject({ sprawa_id: sprawa, kategoria: "windykacja", plan: "pro" });

    const poczta = db.surowa.prepare("SELECT rodzaj, ok FROM poczta_dziennik").all();
    expect(poczta).toEqual([{ rodzaj: "potwierdzenie-zamowienia", ok: 1 }, { rodzaj: "signup-verify", ok: 1 }]);
  });

  it("Worker odrzuca płatność za sprawę z kwotą lub walutą spoza cennika", async () => {
    const db = bazaD1();
    const sprawa = dodajSprawe(db);
    const wywolania = mockFetch();
    const zd = JSON.parse(zdarzenie("cs_zla_kwota", sprawa)) as {
      data: { object: { amount_total: number; currency: string } };
    };
    zd.data.object.amount_total = 100;
    const cialo = JSON.stringify(zd);

    const odp = await webhook(cialo, podpisane(cialo), srodowisko(db));
    expect(await odp.json()).toMatchObject({ pominiete: true, powod: "kwota_niezgodna" });
    expect((db.surowa.prepare("SELECT status FROM cases WHERE id = ?").get(sprawa) as { status: string }).status).toBe("pending");
    expect(wywolania.filter((w) => w.adres === "https://proxy.test/engine/zlec")).toHaveLength(0);
  });

  it("sprawa z kreatora opłacona jako dokupienie (lex-boost, 99 zł): bez analizy, alert do obsługi", async () => {
    const db = bazaD1();
    const sprawa = dodajSprawe(db);
    const wywolania = mockFetch();
    const cialo = JSON.stringify({
      type: "checkout.session.completed",
      data: { object: { id: "cs_tani", payment_status: "paid", amount_total: 12177, customer_email: "k@example.com", metadata: { caseId: sprawa, planId: "lex-boost" } } },
    });
    const odp = await webhook(cialo, podpisane(cialo), srodowisko(db));
    expect(await odp.json()).toMatchObject({ pominiete: true, powod: "plan_niezgodny" });
    expect((db.surowa.prepare("SELECT status FROM cases WHERE id = ?").get(sprawa) as { status: string }).status).toBe("pending");
    expect(wywolania.filter((w) => w.adres === "https://proxy.test/engine/zlec")).toHaveLength(0);
    expect(db.surowa.prepare("SELECT rodzaj FROM poczta_dziennik").all()).toEqual([{ rodzaj: "alert-operatora" }, { rodzaj: "platnosc-do-wyjasnienia" }]);
  });

  it("sprawa dokupienia opłacona swoim produktem rusza normalnie", async () => {
    const db = bazaD1();
    const rodzic = dodajSprawe(db, { status: "completed", result: JSON.stringify({ findings: [] }) });
    const sprawa = dodajSprawe(db, { plan: "lex-boost", parent_case_id: rodzic });
    const wywolania = mockFetch();
    const cialo = JSON.stringify({
      type: "checkout.session.completed",
      data: { object: {
        id: "cs_dok", payment_status: "paid", amount_total: 12177, currency: "pln",
        customer_email: "k@example.com", metadata: { caseId: sprawa, planId: "lex-boost" },
      } },
    });
    expect((await webhook(cialo, podpisane(cialo), srodowisko(db))).status).toBe(200);
    expect(wywolania.filter((w) => w.adres === "https://proxy.test/engine/zlec")).toHaveLength(1);
  });

  it("sprawa dokupienia opłacona pakietem z kreatora: bez analizy", async () => {
    const db = bazaD1();
    const rodzic = dodajSprawe(db, { status: "completed", result: JSON.stringify({ findings: [] }) });
    const sprawa = dodajSprawe(db, { plan: "rozbudowa-analizy", parent_case_id: rodzic });
    mockFetch();
    const cialo = zdarzenie("cs_zly", sprawa);
    const odp = await webhook(cialo, podpisane(cialo), srodowisko(db));
    expect(await odp.json()).toMatchObject({ powod: "plan_niezgodny" });
  });

  it("powtórka tej samej sesji Stripe nie liczy analizy ani zakupu drugi raz", async () => {
    const db = bazaD1();
    const sprawa = dodajSprawe(db);
    const wywolania = mockFetch();
    const cialo = zdarzenie("cs_test_2", sprawa);
    await webhook(cialo, podpisane(cialo), srodowisko(db));
    const przed = wywolania.length;
    const odp = await webhook(cialo, podpisane(cialo), srodowisko(db));
    expect(odp.status).toBe(200);
    expect(wywolania.length).toBe(przed);
    const licznik = db.surowa.prepare("SELECT paid_cases_count AS n FROM users").get() as { n: number };
    expect(licznik.n).toBe(1);
  });
});

describe("Zlecenie do proxy (engine-cli.ts)", () => {
  const zadanie = { sprawa_id: "abc", kategoria: "windykacja" };

  it("podpisuje dokładnie wysłane ciało sekretem proxy", async () => {
    const wywolania = mockFetch();
    const env = srodowisko(bazaD1());
    expect(await zlecEngineCli(zadanie, env)).toEqual({ ok: true, kod: "przyjete" });
    const [w] = wywolania;
    expect(w.adres).toBe("https://proxy.test/engine/zlec");
    const znacznik = w.naglowki.get("X-Worker-Timestamp")!;
    expect(Math.abs(Number(znacznik) - Date.now() / 1000)).toBeLessThan(5);
    expect(w.naglowki.get("X-Worker-Signature")).toBe(podpisHmac(SEKRET_PROXY, znacznik, w.cialo));
  });

  it("kod inny niż 202 oznacza nieprzyjęte zlecenie", async () => {
    mockFetch(() => new Response("{}", { status: 401 }));
    expect(await zlecEngineCli(zadanie, srodowisko(bazaD1()))).toEqual({ ok: false, kod: "proxy_kod_401" });
  });

  it("błąd sieci daje proxy_nieosiagalny, brak konfiguracji brak_konfiguracji", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNREFUSED"); }));
    expect((await zlecEngineCli(zadanie, srodowisko(bazaD1()))).kod).toBe("proxy_nieosiagalny");
    expect((await zlecEngineCli(zadanie, srodowisko(bazaD1(), { ENGINE_SECRET: "" }))).kod).toBe("brak_konfiguracji");
    expect((await wywolajEngineCli(zadanie, srodowisko(bazaD1(), { ENGINE_URL: "" }))).kod).toBe("brak_konfiguracji");
  });

  it("nieznany tryb zachowuje się jak wyłączony", () => {
    expect(trybEngine(srodowisko(bazaD1(), { ENGINE_TRYB: " wylacznie " }))).toBe("wylacznie");
    expect(trybEngine(srodowisko(bazaD1(), { ENGINE_TRYB: "cokolwiek" }))).toBe("wylaczony");
    expect(trybEngine(srodowisko(bazaD1(), { ENGINE_TRYB: undefined }))).toBe("wylaczony");
  });
});
