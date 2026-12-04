// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { mockFetch, bazaD1, dodajSprawe, kontekst, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";

afterEach(() => vi.unstubAllGlobals());

const WYNIK = { findings: [{ tytul: "Termin na sprzeciw" }], action: "Wnieś sprzeciw", rulings: [] };

async function oddzwon(db: BazaTestowa, sprawa: string, ladunek: unknown) {
  const ctx = kontekst();
  const odp = await worker.fetch(new Request(`https://api.e-kancelaria.app/wynik-cli/${sprawa}`, {
    method: "POST",
    headers: { "X-Worker-Secret": SEKRET_WORKERA, "cf-connecting-ip": "192.0.2.20", "Content-Type": "application/json" },
    body: typeof ladunek === "string" ? ladunek : JSON.stringify(ladunek),
  }), srodowisko(db), ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
  return odp;
}

const stan = (db: BazaTestowa, id: string) =>
  (db.surowa.prepare("SELECT status FROM cases WHERE id = ?").get(id) as { status: string }).status;
const biegi = (db: BazaTestowa, id: string) =>
  db.surowa.prepare("SELECT ok, kod FROM analizy_cli WHERE case_id = ? ORDER BY id").all(id);

describe("POST /wynik-cli/<sprawa> (oddzwonienie proxy)", () => {
  it("udany wynik kończy sprawę, zapisuje bieg ok=1 i wysyła mail o wyniku", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    const wywolania = mockFetch();
    const odp = await oddzwon(db, id, { ok: true, wynik: WYNIK, czas_ms: 1234, model: "claude-opus-5", konto: "profil-core" });
    expect(odp.status).toBe(200);
    expect(stan(db, id)).toBe("completed");
    expect(biegi(db, id)).toEqual([{ ok: 1, kod: null }]);
    expect(db.surowa.prepare("SELECT konto FROM analizy_cli").get()).toEqual({ konto: "profil-core" });
    expect(wywolania.filter((w) => w.adres.startsWith("https://api.resend.com/"))).toHaveLength(1);
  });

  it("mail o wyniku niesie odsyłacze do PDF, a witryna dostaje zlecenie przygotowania dokumentów", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    const wywolania = mockFetch();
    await oddzwon(db, id, { ok: true, wynik: { ...WYNIK, pismo: { rodzaj: "Sprzeciw", petitum: "Wnoszę.", uzasadnienie: "Bo." } } });
    const mail = wywolania.find((w) => w.adres.startsWith("https://api.resend.com/"));
    const html = (JSON.parse(mail?.cialo ?? "{}") as { html?: string }).html ?? "";
    // W atrybucie href znak & zapisany jest jako encja; klient pocztowy odczytuje go jako &.
    expect(html).toContain(`https://e-kancelaria.app/api/raport?id=${id}&amp;token=token-dostepu`);
    expect(html).toContain(`https://e-kancelaria.app/api/pismo?id=${id}&amp;token=token-dostepu`);
    expect(wywolania.filter((w) => w.adres === `https://e-kancelaria.app/api/dokumenty?id=${id}&token=token-dostepu`)).toHaveLength(1);
  });

  it("wynik bez pisma: w mailu tylko odsyłacz do raportu PDF", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    const wywolania = mockFetch();
    await oddzwon(db, id, { ok: true, wynik: WYNIK });
    const mail = wywolania.find((w) => w.adres.startsWith("https://api.resend.com/"));
    const html = (JSON.parse(mail?.cialo ?? "{}") as { html?: string }).html ?? "";
    expect(html).toContain("/api/raport?id=");
    expect(html).not.toContain("/api/pismo?id=");
  });

  it("spóźniony wynik nie nadpisuje zakończonej sprawy", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "completed", result: JSON.stringify({ findings: ["pierwszy"] }) });
    mockFetch();
    const odp = await oddzwon(db, id, { ok: true, wynik: WYNIK });
    expect(await odp.json()).toEqual({ ok: true, pominiete: "juz_zakonczona" });
    const wynik = db.surowa.prepare("SELECT result FROM cases WHERE id = ?").get(id) as { result: string };
    expect(JSON.parse(wynik.result)).toEqual({ findings: ["pierwszy"] });
  });

  it("spóźnione nieudane oddzwonienie nie otwiera sprawy zakończonej błędem", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "error", result: JSON.stringify({ error: "x", powiadomienie: "wyslane" }) });
    const wywolania = mockFetch();
    const odp = await oddzwon(db, id, { ok: false, kod: "przekroczony_czas" });
    expect(await odp.json()).toEqual({ ok: true, pominiete: "error" });
    expect(stan(db, id)).toBe("error");
    expect(wywolania.filter((w) => w.adres === "https://proxy.test/engine/zlec")).toHaveLength(0);
  });

  it("niepoprawny JSON zwraca 400", async () => {
    const db = bazaD1();
    expect((await oddzwon(db, dodajSprawe(db), "{nie-json")).status).toBe(400);
  });

  it("nieudany bieg w trybie wylacznie: ponowne zlecenie do proxy", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    const wywolania = mockFetch();
    const odp = await oddzwon(db, id, { ok: false, kod: "przekroczony_czas" });
    expect(await odp.json()).toEqual({ ok: true, ponowienie: true });
    expect(biegi(db, id)).toEqual([{ ok: 0, kod: "przekroczony_czas" }]);
    expect(wywolania.filter((w) => w.adres === "https://proxy.test/engine/zlec")).toHaveLength(1);
    expect(stan(db, id)).toBe("analyzing");
  });

  it("wynik ok bez treści analizy liczy się jako nieudany bieg", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    mockFetch();
    await oddzwon(db, id, { ok: true, wynik: { _meta: {} } });
    expect(biegi(db, id)).toEqual([{ ok: 0, kod: "brak_tresci" }]);
  });

  it("trzeci nieudany bieg kończy sprawę błędem bez kolejnego zlecenia", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    const teraz = Date.now();
    for (const kod of ["blad_cli", "zawieszenie"]) {
      db.surowa.prepare("INSERT INTO analizy_cli (case_id, ok, kod, created_at) VALUES (?, 0, ?, ?)").run(id, kod, teraz - 1000);
    }
    const wywolania = mockFetch();
    const odp = await oddzwon(db, id, { ok: false, kod: "brak_json" });
    expect(await odp.json()).toEqual({ ok: true, blad: true });
    expect(stan(db, id)).toBe("error");
    expect(wywolania.filter((w) => w.adres.startsWith("https://proxy.test/"))).toHaveLength(0);
  });

  it("udany bieg zeruje licznik niepowodzeń dla kolejnych biegów", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    const t = Date.now() - 10_000;
    const wstaw = db.surowa.prepare("INSERT INTO analizy_cli (case_id, ok, kod, created_at) VALUES (?, ?, ?, ?)");
    wstaw.run(id, 0, "blad_cli", t); wstaw.run(id, 0, "blad_cli", t + 1); wstaw.run(id, 1, null, t + 2);
    const wywolania = mockFetch();
    expect(await (await oddzwon(db, id, { ok: false, kod: "blad_cli" })).json()).toEqual({ ok: true, ponowienie: true });
    expect(wywolania.some((w) => w.adres === "https://proxy.test/engine/zlec")).toBe(true);
  });
});

describe("Monitor (cron */15): sprawy wiszące w analyzing", () => {
  async function zegar(db: BazaTestowa, cron = "*/15 * * * *") {
    const ctx = kontekst();
    await worker.scheduled({ cron, scheduledTime: Date.now(), noRetry() {} } as ScheduledController,
      srodowisko(db), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
  }

  it("sprawa starsza niż 35 min: zapis brak_oddzwonienia i ponowne zlecenie", async () => {
    const db = bazaD1();
    const stara = dodajSprawe(db, { status: "analyzing", updated_at: Date.now() - 36 * 60_000 });
    const swieza = dodajSprawe(db, { status: "analyzing", updated_at: Date.now() - 5 * 60_000 });
    const wywolania = mockFetch();
    await zegar(db);
    expect(biegi(db, stara)).toEqual([{ ok: 0, kod: "brak_oddzwonienia" }]);
    expect(biegi(db, swieza)).toEqual([]);
    const zlecenia = wywolania.filter((w) => w.adres === "https://proxy.test/engine/zlec");
    expect(zlecenia.map((w) => JSON.parse(w.cialo).sprawa_id)).toEqual([stara]);
  });

  it("po trzech nieudanych biegach monitor kończy sprawę błędem", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing", updated_at: Date.now() - 40 * 60_000 });
    for (let i = 0; i < 2; i++) {
      db.surowa.prepare("INSERT INTO analizy_cli (case_id, ok, kod, created_at) VALUES (?, 0, 'blad_cli', ?)").run(id, Date.now() - 1000);
    }
    const wywolania = mockFetch();
    await zegar(db);
    expect(stan(db, id)).toBe("error");
    // Monitor pyta proxy o stan zlecenia, ale po trzecim nieudanym biegu niczego nie zleca.
    expect(wywolania.filter((w) => w.adres === "https://proxy.test/engine/zlec")).toHaveLength(0);
  });

  it("zlecenie przez POST /analyze z sekretem trafia do proxy", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "paid" });
    const wywolania = mockFetch();
    const ctx = kontekst();
    const odp = await worker.fetch(new Request(`https://api.e-kancelaria.app/analyze/${id}`, {
      method: "POST", headers: { "X-Worker-Secret": SEKRET_WORKERA, "cf-connecting-ip": "192.0.2.30" },
    }), srodowisko(db), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
    expect(odp.status).toBe(200);
    expect(stan(db, id)).toBe("analyzing");
    expect(wywolania.filter((w) => w.adres === "https://proxy.test/engine/zlec")).toHaveLength(1);
  });
});
