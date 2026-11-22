// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { signJwt } from "../src/lib/auth";
import { ZDARZENIA_SERWERA } from "../src/lib/lejek";
import { ZDARZENIA_PRZEGLADARKI } from "../src/routes/track";
import { mockFetch, bazaD1, dodajSprawe, kontekst, podpisHmac, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";

afterEach(() => vi.unstubAllGlobals());

let licznikIp = 0;
const noweIp = () => `192.0.2.${150 + ++licznikIp % 90}`;
const ORIGIN = "https://e-kancelaria.app";

async function zapytaj(db: BazaTestowa, sciezka: string, opcje: RequestInit = {}) {
  const naglowki = new Headers(opcje.headers);
  if (!naglowki.has("cf-connecting-ip")) naglowki.set("cf-connecting-ip", noweIp());
  const ctx = kontekst();
  const odp = await worker.fetch(new Request(`https://api.e-kancelaria.app${sciezka}`, { ...opcje, headers: naglowki }),
    srodowisko(db), ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
  return odp;
}

const zdarzenia = (db: BazaTestowa, nazwa?: string) =>
  db.surowa.prepare(`SELECT event, session_id, props FROM funnel_events ${nazwa ? "WHERE event = ?" : ""} ORDER BY id`)
    .all(...(nazwa ? [nazwa] : [])) as Array<{ event: string; session_id: string | null; props: string | null }>;

describe("Lejek: zdarzenia serwerowe (WORKER-DANE-11)", () => {
  const zgody = { regulamin: true, owu: true, rodo: true, zadanieSwiadczenia: true, utrataOdstapienia: true, wersja: "regulamin:2026-10-07" };

  it("POST /cases zapisuje case_created z numerem sprawy, pakietem i kategorią (bez adresu e-mail)", async () => {
    const db = bazaD1();
    const odp = await zapytaj(db, "/cases", {
      method: "POST",
      body: JSON.stringify({ email: "klient@example.com", category: "windykacja", plan: "pro", zgody }),
    });
    const { caseId } = await odp.json() as { caseId: string };
    const [z] = zdarzenia(db, "case_created");
    expect(z.session_id).toBe(caseId);
    expect(JSON.parse(z.props!)).toEqual({ plan: "pro", kategoria: "windykacja" });
    expect(JSON.stringify(zdarzenia(db))).not.toContain("klient@example.com");
  });

  it("odrzucone zgłoszenie (brak zgód) nie zostawia zdarzenia", async () => {
    const db = bazaD1();
    const odp = await zapytaj(db, "/cases", {
      method: "POST", body: JSON.stringify({ email: "klient@example.com", category: "windykacja" }),
    });
    expect(odp.status).toBe(400);
    expect(zdarzenia(db)).toEqual([]);
  });

  it("webhook zapisuje case_paid raz, także przy powtórce dostawy", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending" });
    mockFetch();
    const cialo = JSON.stringify({
      id: "evt_1", type: "checkout.session.completed",
      data: { object: { id: "cs_live_9", payment_status: "paid", amount_total: 49077, currency: "pln", customer_email: "klient@example.com", metadata: { caseId: id, planId: "pro" } } },
    });
    for (let i = 0; i < 2; i++) {
      const znacznik = String(Math.floor(Date.now() / 1000));
      await zapytaj(db, "/webhook", {
        method: "POST", body: cialo,
        headers: { "X-Worker-Timestamp": znacznik, "X-Worker-Signature": podpisHmac(SEKRET_WORKERA, znacznik, cialo) },
      });
    }
    const paid = zdarzenia(db, "case_paid");
    expect(paid).toHaveLength(1);
    expect(paid[0].session_id).toBe(id);
    expect(JSON.parse(paid[0].props!)).toEqual({ plan: "pro", kwotaZl: 399 });
  });

  describe("result_viewed", () => {
    const gotowa = (db: BazaTestowa) => dodajSprawe(db, { status: "completed", result: JSON.stringify({ findings: [] }), plan: "pro" });

    it("pierwsze wyświetlenie ze strony klienta zapisuje zdarzenie, kolejne odpytania nie", async () => {
      const db = bazaD1();
      const id = gotowa(db);
      for (let i = 0; i < 3; i++) {
        const odp = await zapytaj(db, `/cases/${id}?token=token-dostepu`, { headers: { Origin: ORIGIN } });
        expect(odp.status).toBe(200);
      }
      const wyswietlenia = zdarzenia(db, "result_viewed");
      expect(wyswietlenia).toHaveLength(1);
      expect(wyswietlenia[0].session_id).toBe(id);
    });

    it("odczyt serwera witryny (bez Origin, np. składanie PDF po analizie) nie jest wyświetleniem", async () => {
      const db = bazaD1();
      const id = gotowa(db);
      expect((await zapytaj(db, `/cases/${id}?token=token-dostepu`)).status).toBe(200);
      expect(zdarzenia(db, "result_viewed")).toEqual([]);
    });

    it("zły token i sprawa w trakcie analizy nie dają zdarzenia", async () => {
      const db = bazaD1();
      const id = gotowa(db);
      const wTrakcie = dodajSprawe(db, { status: "analyzing" });
      expect((await zapytaj(db, `/cases/${id}?token=zly-token-dostepu`, { headers: { Origin: ORIGIN } })).status).toBe(403);
      expect((await zapytaj(db, `/cases/${wTrakcie}`, { headers: { Origin: ORIGIN } })).status).toBe(200);
      expect(zdarzenia(db, "result_viewed")).toEqual([]);
    });

    it("właściciel z sesją, bez tokenu, też liczy się jako wyświetlenie", async () => {
      const db = bazaD1();
      const id = dodajSprawe(db, { status: "completed", result: JSON.stringify({ findings: [] }), user_id: "konto-1", access_token: "inny" });
      // Sesja liczy się tylko dla istniejącego konta (SEC-02).
      db.surowa.prepare("INSERT INTO users (id, email, terms_accepted_at, created_at) VALUES ('konto-1', 'klient@example.com', 0, 0)").run();
      const jwt = await signJwt({ sub: "konto-1", email: "klient@example.com" }, "0".repeat(64));
      const odp = await zapytaj(db, `/cases/${id}`, { headers: { Origin: ORIGIN, Cookie: `ek_session=${jwt}` } });
      expect(odp.status).toBe(200);
      expect(zdarzenia(db, "result_viewed")).toHaveLength(1);
    });
  });
});

describe("POST /track: zdarzenia przeglądarki i serwera", () => {
  const wyslij = (db: BazaTestowa, cialo: unknown, naglowki: Record<string, string> = {}) =>
    zapytaj(db, "/track", { method: "POST", body: JSON.stringify(cialo), headers: naglowki });

  it("zdarzenie przeglądarki z listy jest zapisywane", async () => {
    const db = bazaD1();
    expect((await wyslij(db, { event: "category_selected", sid: "s_1", props: { categoryId: "rozwod" } })).status).toBe(200);
    expect(zdarzenia(db)).toEqual([{ event: "category_selected", session_id: "s_1", props: '{"categoryId":"rozwod"}' }]);
  });

  it.each([...ZDARZENIA_SERWERA])("zdarzenie serwerowe %s bez sekretu jest odrzucone i niezapisane", async (nazwa) => {
    const db = bazaD1();
    expect((await wyslij(db, { event: nazwa, sid: "x" })).status).toBe(400);
    expect((await wyslij(db, { event: nazwa, sid: "x" }, { "X-Worker-Secret": "zly" })).status).toBe(400);
    expect(zdarzenia(db)).toEqual([]);
  });

  it("zdarzenie serwerowe z sekretem serwera jest zapisywane", async () => {
    const db = bazaD1();
    const odp = await wyslij(db, { event: "checkout_session_created", sid: "sprawa-1", props: { planId: "basic" } },
      { "X-Worker-Secret": SEKRET_WORKERA });
    expect(odp.status).toBe(200);
    expect(zdarzenia(db, "checkout_session_created")).toHaveLength(1);
  });

  it("nieznane zdarzenie dostaje 400 także z sekretem", async () => {
    const db = bazaD1();
    expect((await wyslij(db, { event: "wymyslone" }, { "X-Worker-Secret": SEKRET_WORKERA })).status).toBe(400);
  });

  it("listy zdarzeń przeglądarki i serwera są rozłączne", () => {
    for (const nazwa of ZDARZENIA_SERWERA) expect(ZDARZENIA_PRZEGLADARKI.has(nazwa)).toBe(false);
  });
});

// Wykaz zdarzeń musi zgadzać się z tym, co faktycznie wysyła witryna: zdarzenie bez wpisu
// przepada po cichu (400 gaszone w przeglądarce), a wpis bez nadawcy zawyża obraz pomiaru.
const KATALOG_APLIKACJI = path.join(__dirname, "..", "..", "aplikacja", "src");

function zrodla(katalog: string): string[] {
  return readdirSync(katalog).flatMap((nazwa) => {
    const pelna = path.join(katalog, nazwa);
    if (statSync(pelna).isDirectory()) return zrodla(pelna);
    return /\.(ts|tsx)$/.test(nazwa) && !/\.test\.(ts|tsx)$/.test(nazwa) ? [pelna] : [];
  });
}

function nazwyZ(wzorzec: RegExp, pliki: string[]): Set<string> {
  const wynik = new Set<string>();
  for (const plik of pliki) for (const m of readFileSync(plik, "utf8").matchAll(wzorzec)) wynik.add(m[1]);
  return wynik;
}

describe.skipIf(!existsSync(KATALOG_APLIKACJI))("Wykaz zdarzeń a kod witryny", () => {
  const pliki = existsSync(KATALOG_APLIKACJI) ? zrodla(KATALOG_APLIKACJI) : [];

  it("każde trackFunnel() w witrynie ma wpis w ZDARZENIA_PRZEGLADARKI i odwrotnie", () => {
    const wysylane = nazwyZ(/trackFunnel\(\s*"([a-z_]+)"/g, pliki);
    // Pomiar czasu na stronie (strona_czas) wysyła skrypt public/_o.js, poza src.
    const skryptPomiaru = path.join(KATALOG_APLIKACJI, "..", "public", "_o.js");
    if (existsSync(skryptPomiaru)) for (const n of nazwyZ(/event:\s*"([a-z_]+)"/g, [skryptPomiaru])) wysylane.add(n);
    expect(wysylane.size).toBeGreaterThan(5);
    expect([...wysylane].filter((n) => !ZDARZENIA_PRZEGLADARKI.has(n))).toEqual([]);
    expect([...ZDARZENIA_PRZEGLADARKI].filter((n) => !wysylane.has(n))).toEqual([]);
  });

  it("każde zdarzenie serwerowe ma nadawcę w Workerze albo w witrynie", () => {
    const zWitryny = nazwyZ(/wyslijZdarzenieLejka\(\s*"([a-z_]+)"/g, pliki);
    const katalogWorkera = path.join(__dirname, "..", "src");
    const zWorkera = nazwyZ(/zapiszZdarzenie(?:Lejka|RazNaSprawe)\(\s*env,\s*"([a-z_]+)"/g, zrodla(katalogWorkera));
    const nadawcy = new Set([...zWitryny, ...zWorkera]);
    expect([...ZDARZENIA_SERWERA].filter((n) => !nadawcy.has(n))).toEqual([]);
    expect([...nadawcy].filter((n) => !ZDARZENIA_SERWERA.has(n))).toEqual([]);
  });
});
