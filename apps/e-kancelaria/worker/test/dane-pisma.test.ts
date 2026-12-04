// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { analyzeCase } from "../src/routes/analyze";
import { signJwt } from "../src/lib/auth";
import {
  adresPelny, dlaEngine, odczytajDanePisma, peselPoprawny, walidujDanePisma, type DanePisma,
} from "../src/lib/dane-pisma";
import { mockFetch, bazaD1, dodajSprawe, kontekst, srodowisko, type BazaTestowa } from "./mocks";

afterEach(() => vi.unstubAllGlobals());

const PESEL = "44051401359";
const PELNE = {
  klient: { imie_nazwisko: "Jan Kowalski", adres: "ul. Długa 5/7", kod_pocztowy: "00-001", miejscowosc: "Warszawa", pesel: PESEL },
  strona_przeciwna: { nazwa: "Kredyt-Pol Sp. z o.o.", adres: "ul. Prosta 1, 00-002 Warszawa" },
  sygnatura: "VI Nc-e 1234567/26",
};

let licznikIp = 0;
async function zapytaj(sciezka: string, opcje: RequestInit = {}, env = srodowisko(bazaD1())) {
  const naglowki = new Headers(opcje.headers);
  naglowki.set("cf-connecting-ip", `203.0.113.${++licznikIp}`);
  if (opcje.body && !naglowki.has("Content-Type")) naglowki.set("Content-Type", "application/json");
  const ctx = kontekst();
  const odp = await worker.fetch(new Request(`https://api.e-kancelaria.app${sciezka}`, { ...opcje, headers: naglowki }),
    env, ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
  return odp;
}

const ZGODY = {
  regulamin: true, owu: true, rodo: true, zadanieSwiadczenia: true, utrataOdstapienia: true,
  wersja: "regulamin:2026-04-12;owu:2026-04-12;rodo:2026-04-12;odstapienie:2026-04-12;prywatnosc:2026-10-07",
};

function nowaSprawa(extra: Record<string, unknown> = {}, env = srodowisko(bazaD1())) {
  return zapytaj("/cases", {
    method: "POST",
    body: JSON.stringify({ email: "jan@example.com", category: "windykacja", subtype: "nakaz-zaplaty", plan: "pro", zgody: ZGODY, ...extra }),
  }, env);
}

const kolumna = (db: BazaTestowa, id: string) =>
  db.surowa.prepare("SELECT dane_pisma, dane_pisma_at FROM cases WHERE id = ?").get(id) as { dane_pisma: string | null; dane_pisma_at: number | null };

describe("Walidacja danych do pisma", () => {
  it("PESEL: suma kontrolna", () => {
    expect(peselPoprawny(PESEL)).toBe(true);
    expect(peselPoprawny("44051401358")).toBe(false);
    expect(peselPoprawny("1234")).toBe(false);
    expect(peselPoprawny("4405140135a")).toBe(false);
  });

  it("brak danych albo same puste pola to null", () => {
    expect(walidujDanePisma(undefined)).toEqual({ ok: true, dane: null });
    expect(walidujDanePisma(null)).toEqual({ ok: true, dane: null });
    expect(walidujDanePisma({})).toEqual({ ok: true, dane: null });
    expect(walidujDanePisma({ klient: { imie_nazwisko: "  ", pesel: "" }, strona_przeciwna: {}, sygnatura: "" })).toEqual({ ok: true, dane: null });
  });

  it("normalizuje: spacje, kod pocztowy bez myślnika, PESEL ze spacjami, obce klucze znikają", () => {
    const w = walidujDanePisma({
      klient: { imie_nazwisko: "  Jan   Kowalski ", adres: "ul.  Długa 5/7", kod_pocztowy: "00001", miejscowosc: "Warszawa", pesel: "440514 01359", obce: "x" },
      sygnatura: " VI Nc-e 1234567/26 ", cokolwiek: 1,
    });
    expect(w).toEqual({ ok: true, dane: {
      klient: { imie_nazwisko: "Jan Kowalski", adres: "ul. Długa 5/7", kod_pocztowy: "00-001", miejscowosc: "Warszawa", pesel: PESEL },
      sygnatura: "VI Nc-e 1234567/26",
    } });
  });

  it.each([
    [{ klient: { pesel: "44051401358" } }, "pesel"],
    [{ klient: { kod_pocztowy: "0-1" } }, "kod_pocztowy"],
    [{ klient: { miejscowosc: "1234" } }, "miejscowosc"],
    [{ klient: { imie_nazwisko: "Jan <b>Kowalski</b>" } }, "imie_nazwisko"],
    [{ klient: { imie_nazwisko: "x".repeat(121) } }, "imie_nazwisko"],
    [{ klient: { imie_nazwisko: 5 } }, "imie_nazwisko"],
    [{ klient: "Jan" }, "klient"],
    [{ strona_przeciwna: { nazwa: "[nazwa]" } }, "przeciwna_nazwa"],
    [{ strona_przeciwna: { adres: "x".repeat(201) } }, "przeciwna_adres"],
    [{ sygnatura: "bez cyfr" }, "sygnatura"],
    [{ sygnatura: "VI Nc-e 1/26 `rm`" }, "sygnatura"],
    ["tekst", "danePisma"],
  ])("odrzuca %j", (wejscie, pole) => {
    const w = walidujDanePisma(wejscie);
    expect(w.ok).toBe(false);
    if (!w.ok) expect(w.pole).toBe(pole);
  });

  it("widok dla engine: bez PESEL, adres w jednej linii", () => {
    const w = walidujDanePisma(PELNE);
    const dane = (w as { dane: DanePisma }).dane;
    expect(adresPelny(dane.klient)).toBe("ul. Długa 5/7, 00-001 Warszawa");
    const engine = dlaEngine(dane);
    expect(engine).toEqual({
      klient: { imie_nazwisko: "Jan Kowalski", adres: "ul. Długa 5/7, 00-001 Warszawa" },
      strona_przeciwna: PELNE.strona_przeciwna, sygnatura: PELNE.sygnatura,
    });
    expect(JSON.stringify(engine)).not.toContain(PESEL);
    expect(dlaEngine(null)).toBeUndefined();
    expect(dlaEngine({ klient: { pesel: PESEL } })).toBeUndefined();
  });

  it("uszkodzony zapis w D1 to brak danych", () => {
    expect(odczytajDanePisma("{zly")).toBeNull();
    expect(odczytajDanePisma(null)).toBeNull();
    expect(odczytajDanePisma(JSON.stringify(PELNE))?.klient?.pesel).toBe(PESEL);
  });
});

describe("POST /cases z danymi do pisma", () => {
  it("zapisuje dane w D1 (migracja dane_pisma)", async () => {
    const db = bazaD1();
    const odp = await nowaSprawa({ danePisma: PELNE }, srodowisko(db));
    expect(odp.status).toBe(200);
    const { caseId } = await odp.json() as { caseId: string };
    const wiersz = kolumna(db, caseId);
    expect(JSON.parse(wiersz.dane_pisma ?? "{}")).toEqual(PELNE);
    expect(wiersz.dane_pisma_at).toBeGreaterThan(0);
  });

  it("bez danych: kolumny puste", async () => {
    const db = bazaD1();
    const { caseId } = await (await nowaSprawa({}, srodowisko(db))).json() as { caseId: string };
    expect(kolumna(db, caseId)).toEqual({ dane_pisma: null, dane_pisma_at: null });
  });

  it("niepoprawny PESEL: 400 z polem i bez zapisu sprawy", async () => {
    const db = bazaD1();
    const odp = await nowaSprawa({ danePisma: { klient: { pesel: "44051401358" } } }, srodowisko(db));
    expect(odp.status).toBe(400);
    expect(await odp.json()).toMatchObject({ kod: "nieprawidlowe_dane_pisma", pole: "pesel" });
    expect((db.surowa.prepare("SELECT COUNT(*) AS n FROM cases").get() as { n: number }).n).toBe(0);
  });
});

describe("POST /cases/:id/dane-pisma (uzupełnienie po zamówieniu)", () => {
  const wyslij = (db: BazaTestowa, id: string, cialo: unknown, query = "?token=token-dostepu", naglowki: Record<string, string> = {}) =>
    zapytaj(`/cases/${id}/dane-pisma${query}`, { method: "POST", body: JSON.stringify(cialo), headers: naglowki }, srodowisko(db));

  it("z tokenem zapisuje dane i zwraca znormalizowane", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "completed" });
    const odp = await wyslij(db, id, { danePisma: PELNE });
    expect(odp.status).toBe(200);
    expect(await odp.json()).toEqual({ ok: true, danePisma: PELNE });
    expect(JSON.parse(kolumna(db, id).dane_pisma ?? "{}")).toEqual(PELNE);
  });

  it("puste dane kasują zapis", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { dane_pisma: JSON.stringify(PELNE), dane_pisma_at: 1 });
    expect((await wyslij(db, id, { danePisma: {} })).status).toBe(200);
    expect(kolumna(db, id)).toEqual({ dane_pisma: null, dane_pisma_at: null });
  });

  it("bez tokenu 401, zły token 403, brak sprawy 404 — dane nietknięte", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db);
    expect((await wyslij(db, id, { danePisma: PELNE }, "")).status).toBe(401);
    expect((await wyslij(db, id, { danePisma: PELNE }, "?token=zly-token-zly-token")).status).toBe(403);
    expect((await wyslij(db, "00000000-0000-4000-8000-000000000000", { danePisma: PELNE })).status).toBe(404);
    expect(kolumna(db, id).dane_pisma).toBeNull();
  });

  it("sesja właściciela zastępuje token; token w nagłówku działa", async () => {
    const db = bazaD1();
    db.surowa.prepare("INSERT INTO users (id, email, terms_accepted_at, created_at) VALUES ('u1', 'klient@example.com', 1, 1)").run();
    const id = dodajSprawe(db, { user_id: "u1" });
    const sesja = await signJwt({ sub: "u1", email: "klient@example.com" }, srodowisko(db).JWT_SECRET);
    expect((await wyslij(db, id, { danePisma: PELNE }, "", { Cookie: `ek_session=${sesja}` })).status).toBe(200);
    expect((await wyslij(db, id, { danePisma: { sygnatura: "I C 1/26" } }, "", { "X-Access-Token": "token-dostepu" })).status).toBe(200);
    expect(JSON.parse(kolumna(db, id).dane_pisma ?? "{}")).toEqual({ sygnatura: "I C 1/26" });
  });

  it("niepoprawne dane: 400; za duże żądanie: 413; zły JSON: 400", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db);
    const zly = await wyslij(db, id, { danePisma: { klient: { pesel: "1" } } });
    expect(zly.status).toBe(400);
    expect(await zly.json()).toMatchObject({ pole: "pesel" });
    const duze = await zapytaj(`/cases/${id}/dane-pisma?token=token-dostepu`,
      { method: "POST", body: "{}", headers: { "Content-Length": "9000", "Content-Type": "application/json" } }, srodowisko(db));
    expect(duze.status).toBe(413);
    const bzdura = await zapytaj(`/cases/${id}/dane-pisma?token=token-dostepu`, { method: "POST", body: "{zly" }, srodowisko(db));
    expect(bzdura.status).toBe(400);
  });
});

describe("GET /cases/:id oddaje dane do pisma tylko właścicielowi wyniku", () => {
  it("z tokenem: danePisma z PESEL; bez tokenu 401 i bez danych", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "completed", result: JSON.stringify({ findings: [] }), dane_pisma: JSON.stringify(PELNE) });
    const z = await zapytaj(`/cases/${id}?token=token-dostepu`, {}, srodowisko(db));
    expect(await z.json()).toMatchObject({ status: "completed", danePisma: PELNE });
    const bez = await zapytaj(`/cases/${id}`, {}, srodowisko(db));
    expect(bez.status).toBe(401);
    expect(await bez.text()).not.toContain(PESEL);
  });

  it("sprawa w toku: tylko status, bez danych", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing", dane_pisma: JSON.stringify(PELNE) });
    const tekst = await (await zapytaj(`/cases/${id}`, {}, srodowisko(db))).text();
    expect(tekst).not.toContain(PESEL);
    expect(JSON.parse(tekst)).toEqual({ status: "analyzing", dokupienie: null, plan: "basic", platnosc: null });
  });

  it("sprawa dokupiona dziedziczy dane po macierzystej", async () => {
    const db = bazaD1();
    const rodzic = dodajSprawe(db, { status: "completed", result: "{}", dane_pisma: JSON.stringify(PELNE) });
    const dziecko = dodajSprawe(db, { status: "completed", result: "{}", parent_case_id: rodzic });
    const odp = await (await zapytaj(`/cases/${dziecko}?token=token-dostepu`, {}, srodowisko(db))).json() as { danePisma: unknown };
    expect(odp.danePisma).toEqual(PELNE);
  });
});

describe("Zlecenie dla engine", () => {
  it("niesie dane stron bez PESEL", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { plan: "pro", dane_pisma: JSON.stringify(PELNE), answers: JSON.stringify({ opis: "Nakaz zapłaty" }) });
    const wywolania = mockFetch();
    await analyzeCase(id, srodowisko(db));
    const zlecenie = wywolania.find((w) => w.adres === "https://proxy.test/engine/zlec");
    expect(zlecenie).toBeTruthy();
    const zadanie = JSON.parse(zlecenie?.cialo ?? "{}") as Record<string, unknown>;
    expect(zadanie.dane_stron).toEqual({
      klient: { imie_nazwisko: "Jan Kowalski", adres: "ul. Długa 5/7, 00-001 Warszawa" },
      strona_przeciwna: PELNE.strona_przeciwna, sygnatura: PELNE.sygnatura,
    });
    expect(zlecenie?.cialo).not.toContain(PESEL);
  });

  it("bez danych klienta zlecenie nie ma pola dane_stron", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { plan: "basic" });
    const wywolania = mockFetch();
    await analyzeCase(id, srodowisko(db));
    const zadanie = JSON.parse(wywolania.find((w) => w.adres === "https://proxy.test/engine/zlec")?.cialo ?? "{}") as Record<string, unknown>;
    expect(zadanie).not.toHaveProperty("dane_stron");
  });
});

describe("RODO: dane do pisma przy usunięciu konta i w eksporcie", () => {
  async function konto(db: BazaTestowa) {
    db.surowa.prepare("INSERT INTO users (id, email, terms_accepted_at, created_at) VALUES ('u1', 'klient@example.com', 1, 1)").run();
    const id = dodajSprawe(db, { user_id: "u1", status: "completed", result: JSON.stringify({ findings: [] }), dane_pisma: JSON.stringify(PELNE), dane_pisma_at: 5 });
    const sesja = await signJwt({ sub: "u1", email: "klient@example.com" }, srodowisko(db).JWT_SECRET);
    return { id, naglowki: { Cookie: `ek_session=${sesja}` } };
  }

  it("usunięcie konta zeruje dane do pisma razem z wynikiem i prosi witrynę o usunięcie PDF-ów", async () => {
    const db = bazaD1();
    const { id, naglowki } = await konto(db);
    const wywolania: Array<{ adres: string; naglowki: Headers; cialo: string }> = [];
    vi.stubGlobal("fetch", vi.fn(async (wejscie: RequestInfo | URL, opcje?: RequestInit) => {
      const z = new Request(wejscie, opcje);
      wywolania.push({ adres: z.url, naglowki: z.headers, cialo: await z.text() });
      return new Response(JSON.stringify({ ok: true, usuniete: 2 }), { status: 200 });
    }));
    const pusteR2 = { list: async () => ({ objects: [], truncated: false }), delete: async () => undefined } as unknown as R2Bucket;
    const odp = await zapytaj("/users/me/usun", { method: "POST", headers: { ...naglowki, "Content-Type": "application/json" }, body: "{}" }, srodowisko(db, { FILES: pusteR2 }));
    expect(odp.status).toBe(200);
    expect(await odp.json()).toMatchObject({ ok: true, sprawy: 1, dokumenty_pdf: true });
    expect(wywolania).toHaveLength(1);
    expect(wywolania[0].adres).toBe("https://e-kancelaria.app/api/dokumenty/usun");
    expect(wywolania[0].naglowki.get("X-Worker-Secret")).toBe("sekret-workera-testowy");
    expect(JSON.parse(wywolania[0].cialo)).toEqual({ ids: [id] });
    expect(kolumna(db, id)).toEqual({ dane_pisma: null, dane_pisma_at: null });
    const wiersz = db.surowa.prepare("SELECT email, answers, result FROM cases WHERE id = ?").get(id) as Record<string, unknown>;
    expect(wiersz.result).toBeNull();
    expect(String(wiersz.email)).toMatch(/@e-kancelaria\.invalid$/);
  });

  it("nieudane usunięcie PDF-ów w witrynie nie cofa anonimizacji i jest zgłoszone w odpowiedzi", async () => {
    const db = bazaD1();
    const { id, naglowki } = await konto(db);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("witryna niedostępna"); }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const pusteR2 = { list: async () => ({ objects: [], truncated: false }), delete: async () => undefined } as unknown as R2Bucket;
    const odp = await zapytaj("/users/me/usun", { method: "POST", headers: { ...naglowki, "Content-Type": "application/json" }, body: "{}" }, srodowisko(db, { FILES: pusteR2 }));
    expect(await odp.json()).toMatchObject({ ok: true, dokumenty_pdf: false });
    expect(kolumna(db, id).dane_pisma).toBeNull();
  });

  it("eksport (art. 15 RODO) zawiera dane do pisma", async () => {
    const db = bazaD1();
    const { naglowki } = await konto(db);
    const tekst = await (await zapytaj("/users/me/eksport", { headers: naglowki }, srodowisko(db))).text();
    expect(tekst).toContain("Kredyt-Pol");
    expect(tekst).toContain(PESEL);
  });
});
