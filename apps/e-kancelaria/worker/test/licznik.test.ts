// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { signJwt } from "../src/lib/auth";
import { SQL_OPLACONA } from "../src/lib/platnosc";
import { mockFetch, bazaD1, dodajSprawe, kontekst, podpisHmac, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";

afterEach(() => vi.unstubAllGlobals());

let licznikIp = 0;
const noweIp = () => `192.0.2.${10 + ++licznikIp}`;
const teraz = () => Date.now();

function dodajKonto(db: BazaTestowa, id: string, email = "klient@example.com") {
  db.surowa.prepare(
    "INSERT INTO users (id, email, terms_accepted_at, paid_cases_count, created_at) VALUES (?, ?, ?, 0, ?)"
  ).run(id, email, teraz(), teraz());
}

async function zapytaj(db: BazaTestowa, sciezka: string, opcje: RequestInit = {}) {
  const naglowki = new Headers(opcje.headers);
  naglowki.set("cf-connecting-ip", noweIp());
  const ctx = kontekst();
  const odp = await worker.fetch(new Request(`https://api.e-kancelaria.app${sciezka}`, { ...opcje, headers: naglowki }),
    srodowisko(db), ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
  return odp;
}

async function webhook(db: BazaTestowa, zdarzenie: unknown) {
  const cialo = JSON.stringify(zdarzenie);
  const znacznik = String(Math.floor(Date.now() / 1000));
  return zapytaj(db, "/webhook", {
    method: "POST", body: cialo,
    headers: { "X-Worker-Timestamp": znacznik, "X-Worker-Signature": podpisHmac(SEKRET_WORKERA, znacznik, cialo) },
  });
}

const licznikKonta = (db: BazaTestowa, id: string) =>
  (db.surowa.prepare("SELECT paid_cases_count AS n FROM users WHERE id = ?").get(id) as { n: number }).n;

describe("Licznik opłaconych spraw konta (WORKER-DANE-11)", () => {
  it("GET /users/me liczy opłacone sprawy z tabeli cases, nie z zapisanego licznika", async () => {
    const db = bazaD1();
    dodajKonto(db, "konto-1");
    dodajSprawe(db, { user_id: "konto-1", stripe_session_id: "cs_live_a", platnosc: "oplacona", status: "completed" });
    dodajSprawe(db, { user_id: "konto-1", stripe_session_id: "cs_test_stara", platnosc: null, status: "completed" });
    dodajSprawe(db, { user_id: "konto-1", stripe_session_id: "cs_live_b", platnosc: "zwrocona", status: "refunded" });
    dodajSprawe(db, { user_id: "konto-1", stripe_session_id: "cs_live_c", platnosc: "oczekuje", status: "pending" });
    dodajSprawe(db, { user_id: "konto-1", status: "pending" });
    dodajSprawe(db, { user_id: "inne-konto", stripe_session_id: "cs_live_d", platnosc: "oplacona" });
    const jwt = await signJwt({ sub: "konto-1", email: "klient@example.com" }, "0".repeat(64));
    const odp = await zapytaj(db, "/users/me", { headers: { Cookie: `ek_session=${jwt}` } });
    expect(odp.status).toBe(200);
    expect((await odp.json() as { paidCasesCount: number }).paidCasesCount).toBe(2);
  });

  it("lista spraw konta oznacza jako opłacone te same sprawy co licznik", async () => {
    const db = bazaD1();
    dodajKonto(db, "konto-1");
    dodajSprawe(db, { user_id: "konto-1", stripe_session_id: "cs_live_a", platnosc: "oplacona" });
    dodajSprawe(db, { user_id: "konto-1", stripe_session_id: "cs_live_b", platnosc: "zwrocona" });
    const jwt = await signJwt({ sub: "konto-1", email: "klient@example.com" }, "0".repeat(64));
    const odp = await zapytaj(db, "/users/me/cases", { headers: { Cookie: `ek_session=${jwt}` } });
    const { cases } = await odp.json() as { cases: Array<{ oplacona: boolean }> };
    expect(cases.filter((c) => c.oplacona)).toHaveLength(1);
  });

  it("webhook przelicza zapisany licznik także dla spraw sprzed webhooka", async () => {
    const db = bazaD1();
    dodajKonto(db, "konto-1");
    dodajSprawe(db, { user_id: "konto-1", stripe_session_id: "cs_test_stara", platnosc: null, status: "completed" });
    const nowa = dodajSprawe(db, { status: "pending", email: "klient@example.com" });
    mockFetch();
    await webhook(db, {
      id: "evt_a", type: "checkout.session.completed",
      data: { object: { id: "cs_live_n", payment_status: "paid", amount_total: 18327, currency: "pln", customer_email: "klient@example.com", metadata: { caseId: nowa, planId: "basic" } } },
    });
    expect(licznikKonta(db, "konto-1")).toBe(2);
  });

  it("zwrot pełny zmniejsza licznik konta", async () => {
    const db = bazaD1();
    dodajKonto(db, "konto-1");
    const id = dodajSprawe(db, { user_id: "konto-1", stripe_session_id: "cs_live_a", platnosc: "oplacona", status: "paid" });
    db.surowa.prepare("UPDATE users SET paid_cases_count = 1 WHERE id = 'konto-1'").run();
    mockFetch();
    await webhook(db, {
      id: "evt_r", type: "charge.refunded",
      data: { object: { id: "ch_1", amount: 14900, amount_refunded: 14900, refunded: true, metadata: { caseId: id } } },
    });
    expect(licznikKonta(db, "konto-1")).toBe(0);
  });

  it("zwrot częściowy nie zmniejsza licznika", async () => {
    const db = bazaD1();
    dodajKonto(db, "konto-1");
    const id = dodajSprawe(db, { user_id: "konto-1", stripe_session_id: "cs_live_a", platnosc: "oplacona", status: "completed" });
    db.surowa.prepare("UPDATE users SET paid_cases_count = 1 WHERE id = 'konto-1'").run();
    mockFetch();
    await webhook(db, {
      id: "evt_r2", type: "charge.refunded",
      data: { object: { id: "ch_2", amount: 14900, amount_refunded: 5000, refunded: false, metadata: { caseId: id } } },
    });
    expect(licznikKonta(db, "konto-1")).toBe(1);
  });
});

describe("Migracja etapu 6: przeliczenie licznika", () => {
  it("polecenie z migracji daje ten sam wynik co definicja SQL_OPLACONA w kodzie", () => {
    const sql = readFileSync(path.join(__dirname, "..", "src", "db", "migracje", "2026-10-07-etap6-dodatek-worker.sql"), "utf8");
    const polecenie = sql.match(/UPDATE users SET paid_cases_count = \([\s\S]*?\);/)?.[0];
    expect(polecenie).toBeDefined();

    const db = bazaD1();
    dodajKonto(db, "k1"); dodajKonto(db, "k2", "drugi@example.com");
    dodajSprawe(db, { user_id: "k1", stripe_session_id: "cs_test_1", platnosc: null });
    dodajSprawe(db, { user_id: "k1", stripe_session_id: "cs_live_2", platnosc: "oplacona" });
    dodajSprawe(db, { user_id: "k1", stripe_session_id: "cs_live_3", platnosc: "zwrocona" });
    dodajSprawe(db, { user_id: "k2", stripe_session_id: "cs_live_4", platnosc: "oczekuje" });
    dodajSprawe(db, { user_id: "k2", stripe_session_id: "cs_live_5", platnosc: "spor" });
    dodajSprawe(db, { user_id: "k2" });
    dodajSprawe(db, { user_id: "k2", platnosc: "abonament" });
    db.surowa.exec(polecenie!);
    expect(licznikKonta(db, "k1")).toBe(2);
    expect(licznikKonta(db, "k2")).toBe(2);
    for (const k of ["k1", "k2"]) {
      const wgKodu = db.surowa.prepare(`SELECT COUNT(*) AS n FROM cases WHERE user_id = ? AND ${SQL_OPLACONA}`).get(k) as { n: number };
      expect(licznikKonta(db, k)).toBe(wgKodu.n);
    }
  });

  it("migracja nadaje token sprawom bez tokenu i nie rusza istniejących", () => {
    const sql = readFileSync(path.join(__dirname, "..", "src", "db", "migracje", "2026-10-07-etap6-dodatek-worker.sql"), "utf8");
    const polecenie = sql.match(/UPDATE cases SET access_token = [\s\S]*?;/)?.[0];
    expect(polecenie).toBeDefined();
    const db = bazaD1();
    const bez = dodajSprawe(db, { access_token: null });
    const pusty = dodajSprawe(db, { access_token: "" });
    const z = dodajSprawe(db, { access_token: "istniejacy-token" });
    db.surowa.exec(polecenie!);
    const token = (id: string) => (db.surowa.prepare("SELECT access_token AS t FROM cases WHERE id = ?").get(id) as { t: string }).t;
    expect(token(bez)).toMatch(/^[0-9a-f]{64}$/);
    expect(token(pusty)).toMatch(/^[0-9a-f]{64}$/);
    expect(token(bez)).not.toBe(token(pusty));
    expect(token(z)).toBe("istniejacy-token");
  });
});
