// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import {
  bezDanychOsobowych, blad, czystePola, usunStareZdarzenia, wzorzecSciezki, zapiszZdarzenie, zerujLimitZapisow,
} from "../src/lib/dziennik";
import { mockFetch, bazaD1, dodajSprawe, kontekst, podpisHmac, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";

beforeEach(() => zerujLimitZapisow());
afterEach(() => vi.unstubAllGlobals());

const wpisy = (db: BazaTestowa, gdzie = "1 = 1") =>
  db.surowa.prepare(`SELECT poziom, zdarzenie, sprawa, kod, czas_ms, szczegoly FROM dziennik_zdarzen WHERE ${gdzie} ORDER BY id`).all() as
    Array<{ poziom: string; zdarzenie: string; sprawa: string | null; kod: string | null; czas_ms: number | null; szczegoly: string | null }>;

const caloscDziennika = (db: BazaTestowa) => JSON.stringify(db.surowa.prepare("SELECT * FROM dziennik_zdarzen").all());

let licznikIp = 0;
async function zapytaj(db: BazaTestowa, sciezka: string, opcje: RequestInit = {}, env = srodowisko(db)) {
  const naglowki = new Headers(opcje.headers);
  naglowki.set("cf-connecting-ip", `203.0.113.${++licznikIp}`);
  const ctx = kontekst();
  const odp = await worker.fetch(new Request(`https://api.e-kancelaria.app${sciezka}`, { ...opcje, headers: naglowki }),
    env, ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
  return odp;
}

describe("Filtr danych osobowych", () => {
  it("usuwa adresy e-mail, tokeny, klucze, numery telefonów i adresy IP", () => {
    const tekst = bezDanychOsobowych(
      "Resend 422: adres jan.kowalski+test@example.com odrzucony; Bearer abc.def-123; klucz re_live_abcdef123456; " +
      "tel. +48 600 700 800; z 192.0.2.44; ?token=tajny123&x=1; sesja cs_live_a1B2c3D4e5F6",
    );
    expect(tekst).not.toMatch(/example\.com|abc\.def|re_live|600 700|192\.0\.2\.44|tajny123|cs_live/);
    expect(tekst).toContain("[adres]");
    expect(tekst).toContain("[ip]");
  });

  it("skraca identyfikatory UUID do 8 znaków, długie ciągi zastępuje znacznikiem i przycina tekst", () => {
    expect(bezDanychOsobowych("sprawa 8ded2e0d-11f7-426a-a32e-209aed018cd6 nie istnieje")).toBe("sprawa 8ded2e0d… nie istnieje");
    expect(bezDanychOsobowych("klucz " + "a1".repeat(30))).toBe("klucz [token]");
    expect(bezDanychOsobowych("ala ma kota ".repeat(100), 50)).toHaveLength(50);
    expect(bezDanychOsobowych(null)).toBe("");
  });

  it("pola: tylko proste wartości o bezpiecznych nazwach, bez zakazanych kluczy", () => {
    const pola = czystePola({
      kod: "proxy_kod_401", plan: "pro", czas_ms: 1200, ok: true, brak: null,
      email: "klient@example.com", odpowiedzi: "treść sprawy", token: "t", wynik: "x",
      zagniezdzone: { imie: "Jan" }, tablica: ["a"], "Zla-Nazwa": "x", nan: Number.NaN, opis: "błąd dla klient@example.com",
    });
    expect(pola).toEqual({ kod: "proxy_kod_401", plan: "pro", czas_ms: 1200, ok: true, brak: null, nan: null, opis: "błąd dla [adres]" });
  });

  it("ścieżka bez identyfikatorów i zapytania", () => {
    expect(wzorzecSciezki("/cases/8ded2e0d-11f7-426a-a32e-209aed018cd6?token=a")).toBe("/cases/:id");
    expect(wzorzecSciezki("/internal/plik/" + "k".repeat(40))).toBe("/internal/plik/:klucz");
  });
});

describe("zapiszZdarzenie", () => {
  it("zapisuje wpis do D1 i do logów z poziomem, sprawą skróconą do 8 znaków i bez danych osobowych", async () => {
    const db = bazaD1();
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await zapiszZdarzenie(srodowisko(db), "wynik.ok", {
      sprawa: "8ded2e0d-11f7-426a-a32e-209aed018cd6", czas_ms: 1234.6, model: "claude-opus-5", email: "klient@example.com",
    });
    expect(wpisy(db)).toEqual([{
      poziom: "info", zdarzenie: "wynik.ok", sprawa: "8ded2e0d", kod: null, czas_ms: 1235, szczegoly: '{"model":"claude-opus-5"}',
    }]);
    expect(log).toHaveBeenCalledOnce();
    const logowany = log.mock.calls[0][0] as Record<string, unknown>;
    expect(logowany).toMatchObject({ poziom: "info", zdarzenie: "wynik.ok", sprawa: "8ded2e0d", model: "claude-opus-5" });
    expect(JSON.stringify(logowany)).not.toContain("klient@example.com");
    expect(caloscDziennika(db)).not.toContain("klient@example.com");
  });

  it("ostrzeżenie i błąd idą na odpowiednie poziomy konsoli", async () => {
    const db = bazaD1();
    const ostrzezenie = vi.spyOn(console, "warn").mockImplementation(() => {});
    const blad_ = vi.spyOn(console, "error").mockImplementation(() => {});
    await zapiszZdarzenie(srodowisko(db), "platnosc.zwrot", { kod: "pelny" }, "warn");
    await blad(srodowisko(db), "wyjatek", new TypeError("zły adres jan@example.com"), { sprawa: "abcdef12xyz" });
    expect(ostrzezenie).toHaveBeenCalledOnce();
    expect(blad_).toHaveBeenCalledOnce();
    expect(wpisy(db)).toEqual([
      { poziom: "warn", zdarzenie: "platnosc.zwrot", sprawa: null, kod: "pelny", czas_ms: null, szczegoly: null },
      { poziom: "error", zdarzenie: "blad.wyjatek", sprawa: "abcdef12", kod: "TypeError", czas_ms: null, szczegoly: '{"opis":"zły adres [adres]"}' },
    ]);
  });

  it("awaria D1 albo brak tabeli nie przerywa obsługi", async () => {
    const db = bazaD1();
    db.surowa.exec("DROP TABLE dziennik_zdarzen");
    vi.spyOn(console, "log").mockImplementation(() => {});
    const bledy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(zapiszZdarzenie(srodowisko(db), "sprawa.zalozona", { sprawa: "abc" })).resolves.toBeUndefined();
    expect(bledy).toHaveBeenCalledOnce();
  });

  it("do D1 trafia najwyżej 120 wpisów na minutę, reszta tylko do Workers Logs", async () => {
    const db = bazaD1();
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    for (let i = 0; i < 125; i++) await zapiszZdarzenie(srodowisko(db), "poczta.wyslana", { rodzaj: "login" });
    expect(wpisy(db)).toHaveLength(120);
    expect(log).toHaveBeenCalledTimes(125);
  });

  it("retencja: info starsze niż 30 dni i błędy starsze niż 180 dni znikają, nowsze zostają", async () => {
    const db = bazaD1();
    const doba = 24 * 60 * 60 * 1000;
    const teraz = Date.now();
    const wstaw = db.surowa.prepare("INSERT INTO dziennik_zdarzen (created_at, poziom, zdarzenie) VALUES (?, ?, ?)");
    wstaw.run(teraz - 31 * doba, "info", "stare.info");
    wstaw.run(teraz - 29 * doba, "info", "nowe.info");
    wstaw.run(teraz - 100 * doba, "error", "srednie.blad");
    wstaw.run(teraz - 181 * doba, "warn", "stare.ostrzezenie");
    wstaw.run(teraz - 181 * doba, "error", "stary.blad");
    expect(await usunStareZdarzenia(srodowisko(db), teraz)).toEqual({ info: 1, bledy: 2 });
    expect(wpisy(db).map((w) => w.zdarzenie)).toEqual(["nowe.info", "srednie.blad"]);
  });
});

describe("Zdarzenia biznesowe w przepływie sprawy", () => {
  it("oddzwonienie z wynikiem: wynik.ok i poczta.wyslana, bez adresu klienta", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    mockFetch();
    const ctx = kontekst();
    await worker.fetch(new Request(`https://api.e-kancelaria.app/wynik-cli/${id}`, {
      method: "POST",
      headers: { "X-Worker-Secret": SEKRET_WORKERA, "cf-connecting-ip": "192.0.2.50", "Content-Type": "application/json" },
      body: JSON.stringify({ ok: true, wynik: { findings: [{ tytul: "T" }], action: "A", rulings: [] }, czas_ms: 4321, model: "claude-opus-5", konto: "a@example.org" }),
    }), srodowisko(db), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
    expect(wpisy(db).map((w) => [w.zdarzenie, w.sprawa, w.kod, w.czas_ms])).toEqual([
      ["wynik.ok", id.slice(0, 8), null, 4321],
      ["poczta.wyslana", null, "wynik-gotowy", null],
    ]);
    expect(caloscDziennika(db)).not.toMatch(/klient@example\.com|a@example\.org|token-dostepu/);
  });

  it("oddzwonienie z błędem engine: wynik.blad_engine z kodem i ponowieniem", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    mockFetch();
    const ctx = kontekst();
    await worker.fetch(new Request(`https://api.e-kancelaria.app/wynik-cli/${id}`, {
      method: "POST",
      headers: { "X-Worker-Secret": SEKRET_WORKERA, "cf-connecting-ip": "192.0.2.51", "Content-Type": "application/json" },
      body: JSON.stringify({ ok: false, kod: "limit_konta", czas_ms: 900 }),
    }), srodowisko(db), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
    const bled = wpisy(db, "zdarzenie = 'wynik.blad_engine'");
    expect(bled).toHaveLength(1);
    expect(bled[0]).toMatchObject({ poziom: "warn", kod: "limit_konta", czas_ms: 900, sprawa: id.slice(0, 8) });
    expect(JSON.parse(bled[0].szczegoly!)).toEqual({ ponowienie: true });
    expect(wpisy(db, "zdarzenie = 'zlecenie.wyslane'")).toHaveLength(1);
  });

  it("opłacenie przez webhook: platnosc.oplacona i zlecenie.wyslane, bez adresu klienta", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db);
    mockFetch();
    const cialo = JSON.stringify({
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_dz", payment_status: "paid", amount_total: 49077, currency: "pln", customer_email: "Klient@Example.com",
        metadata: { caseId: id, planId: "pro" } } },
    });
    const znacznik = String(Math.floor(Date.now() / 1000));
    const ctx = kontekst();
    const odp = await worker.fetch(new Request("https://api.e-kancelaria.app/webhook", {
      method: "POST", body: cialo,
      headers: { "cf-connecting-ip": "192.0.2.52", "X-Worker-Timestamp": znacznik, "X-Worker-Signature": podpisHmac(SEKRET_WORKERA, znacznik, cialo) },
    }), srodowisko(db), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
    expect(odp.status).toBe(200);
    const zdarzenia = wpisy(db).map((w) => w.zdarzenie);
    expect(zdarzenia).toContain("platnosc.oplacona");
    expect(zdarzenia).toContain("zlecenie.wyslane");
    const oplacona = wpisy(db, "zdarzenie = 'platnosc.oplacona'")[0];
    expect(oplacona.sprawa).toBe(id.slice(0, 8));
    expect(JSON.parse(oplacona.szczegoly!)).toMatchObject({ plan: "pro", kwota_gr: 49077 });
    expect(caloscDziennika(db)).not.toMatch(/klient@example\.com|cs_test_dz|token-dostepu/i);
  });

  it("założenie sprawy: sprawa.zalozona z pakietem i kategorią, bez adresu e-mail", async () => {
    const db = bazaD1();
    const odp = await zapytaj(db, "/cases", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "nowy.klient@example.com", category: "windykacja", subtype: "nakaz-zaplaty", plan: "basic", answers: { opis: "treść" },
        zgody: { regulamin: true, owu: true, rodo: true, zadanieSwiadczenia: true, utrataOdstapienia: true, wersja: "regulamin:2026-10-07" },
      }),
    });
    expect(odp.status).toBe(200);
    const zalozona = wpisy(db, "zdarzenie = 'sprawa.zalozona'");
    expect(zalozona).toHaveLength(1);
    expect(JSON.parse(zalozona[0].szczegoly!)).toMatchObject({ plan: "basic", kategoria: "windykacja", podtyp: "nakaz-zaplaty" });
    expect(caloscDziennika(db)).not.toContain("nowy.klient@example.com");
  });

  it("monitor: sprawa opłacona bez startu i wisząca w analyzing zostają w dzienniku jako zlecenie.ponowione", async () => {
    const db = bazaD1();
    const oplacona = dodajSprawe(db, { status: "paid", updated_at: Date.now() - 20 * 60_000 });
    const wiszaca = dodajSprawe(db, { status: "analyzing", updated_at: Date.now() - 40 * 60_000 });
    mockFetch();
    const ctx = kontekst();
    await worker.scheduled({ cron: "*/15 * * * *", scheduledTime: Date.now(), noRetry() {} } as ScheduledController,
      srodowisko(db), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
    const ponowione = wpisy(db, "zdarzenie = 'zlecenie.ponowione'");
    expect(ponowione.map((w) => [w.sprawa, w.kod]).sort()).toEqual([
      [oplacona.slice(0, 8), "monitor_oplacona"], [wiszaca.slice(0, 8), "monitor_analyzing"],
    ].sort());
    expect(ponowione.every((w) => w.poziom === "warn")).toBe(true);
  });

  it("niepowodzenie sprawy: wynik.niepowodzenie z poziomem error, mail klienta i alert nie niosą adresu w dzienniku zdarzeń", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing", plan: "pro" });
    mockFetch();
    const ctx = kontekst();
    await worker.fetch(new Request(`https://api.e-kancelaria.app/wynik-cli/${id}`, {
      method: "POST", headers: { "X-Worker-Secret": SEKRET_WORKERA, "cf-connecting-ip": "192.0.2.53", "Content-Type": "application/json" },
      body: JSON.stringify({ ok: false, kod: "blad_cli" }),
    }), srodowisko(db), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
    const teraz = Date.now();
    for (let i = 0; i < 2; i++) {
      db.surowa.prepare("INSERT INTO analizy_cli (case_id, ok, kod, created_at) VALUES (?, 0, 'blad_cli', ?)").run(id, teraz - 1000 - i);
    }
    const ctx2 = kontekst();
    await worker.fetch(new Request(`https://api.e-kancelaria.app/wynik-cli/${id}`, {
      method: "POST", headers: { "X-Worker-Secret": SEKRET_WORKERA, "cf-connecting-ip": "192.0.2.54", "Content-Type": "application/json" },
      body: JSON.stringify({ ok: false, kod: "blad_cli" }),
    }), srodowisko(db), ctx2 as unknown as ExecutionContext);
    await ctx2.dokoncz();
    const niepowodzenie = wpisy(db, "zdarzenie = 'wynik.niepowodzenie'");
    expect(niepowodzenie).toHaveLength(1);
    expect(niepowodzenie[0]).toMatchObject({ poziom: "error", sprawa: id.slice(0, 8) });
    expect(wpisy(db, "zdarzenie = 'poczta.wyslana'").map((w) => w.kod)).toContain("analiza-nieudana");
    expect(caloscDziennika(db)).not.toContain("klient@example.com");
  });
});

describe("Błędy HTTP i wyjątki", () => {
  it("odpowiedź 5xx zostawia blad.http ze wzorcem ścieżki bez identyfikatora", async () => {
    const db = bazaD1();
    vi.spyOn(console, "error").mockImplementation(() => {});
    db.surowa.exec("DROP TABLE cases");
    const odp = await zapytaj(db, "/cases/8ded2e0d-11f7-426a-a32e-209aed018cd6");
    expect(odp.status).toBe(500);
    const http = wpisy(db, "zdarzenie = 'blad.http'");
    expect(http).toEqual([{
      poziom: "error", zdarzenie: "blad.http", sprawa: null, kod: "500", czas_ms: null,
      szczegoly: '{"sciezka":"/cases/:id","metoda":"GET"}',
    }]);
    expect(wpisy(db, "zdarzenie = 'blad.sprawa_odczyt'")).toHaveLength(1);
  });

  it("wyjątek poza obsługą trasy: JSON 500 z CORS i wpis blad.wyjatek bez adresu e-mail", async () => {
    const db = bazaD1();
    vi.spyOn(console, "error").mockImplementation(() => {});
    const env = srodowisko(db);
    Object.defineProperty(env, "WORKER_SECRET", { get() { throw new Error("awaria konfiguracji dla jan@example.com"); } });
    const odp = await zapytaj(db, "/internal/sprawy", { headers: { Origin: "https://www.e-kancelaria.app" } }, env);
    expect(odp.status).toBe(500);
    expect(await odp.json()).toEqual({ error: "Błąd serwera" });
    expect(odp.headers.get("Access-Control-Allow-Origin")).toBe("https://www.e-kancelaria.app");
    const wyjatek = wpisy(db, "zdarzenie = 'blad.wyjatek'");
    expect(wyjatek).toHaveLength(1);
    expect(wyjatek[0].kod).toBe("Error");
    expect(JSON.parse(wyjatek[0].szczegoly!)).toEqual({ sciezka: "/internal/sprawy", metoda: "GET", opis: "awaria konfiguracji dla [adres]" });
  });
});

describe("GET /internal/dziennik", () => {
  const sekret = { "X-Worker-Secret": SEKRET_WORKERA };

  async function przygotuj() {
    const db = bazaD1();
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    const env = srodowisko(db);
    await zapiszZdarzenie(env, "platnosc.oplacona", { sprawa: "aaaaaaaa-0000", plan: "pro" });
    await zapiszZdarzenie(env, "platnosc.zwrot", { sprawa: "bbbbbbbb-0000", kod: "pelny" }, "warn");
    await zapiszZdarzenie(env, "blad.http", { kod: "500", sciezka: "/cases/:id" }, "error");
    await zapiszZdarzenie(env, "blad.http", { kod: "500", sciezka: "/cases/:id" }, "error");
    return db;
  }

  it("bez sekretu 401, z sekretem wpisy od najnowszego", async () => {
    const db = await przygotuj();
    expect((await zapytaj(db, "/internal/dziennik")).status).toBe(401);
    const odp = await zapytaj(db, "/internal/dziennik", { headers: sekret });
    const dane = await odp.json() as { ok: boolean; ile: number; wpisy: Array<{ zdarzenie: string }> };
    expect(dane.ok).toBe(true);
    expect(dane.ile).toBe(4);
    expect(dane.wpisy[0].zdarzenie).toBe("blad.http");
  });

  it("filtry: poziom, przedrostek zdarzenia, sprawa, limit", async () => {
    const db = await przygotuj();
    const pobierz = async (zapytanie: string) =>
      ((await (await zapytaj(db, `/internal/dziennik?${zapytanie}`, { headers: sekret })).json()) as { wpisy: Array<{ zdarzenie: string }> }).wpisy;
    expect((await pobierz("poziom=error")).map((w) => w.zdarzenie)).toEqual(["blad.http", "blad.http"]);
    expect((await pobierz("zdarzenie=platnosc.")).map((w) => w.zdarzenie).sort()).toEqual(["platnosc.oplacona", "platnosc.zwrot"]);
    expect((await pobierz("sprawa=bbbbbbbb")).map((w) => w.zdarzenie)).toEqual(["platnosc.zwrot"]);
    expect(await pobierz("limit=1")).toHaveLength(1);
    expect(await pobierz(`od=${Date.now() + 60_000}`)).toHaveLength(0);
  });

  it("podsumowanie liczy wpisy wg zdarzenia, poziomu i kodu", async () => {
    const db = await przygotuj();
    const odp = await zapytaj(db, "/internal/dziennik?podsumowanie=1&poziom=error", { headers: sekret });
    expect(await odp.json()).toEqual({ ok: true, podsumowanie: [{ zdarzenie: "blad.http", poziom: "error", kod: "500", n: 2 }] });
  });
});
