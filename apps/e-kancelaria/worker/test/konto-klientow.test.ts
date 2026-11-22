// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import { PRODUKTY, bruttoZNetto, produkt } from "../src/lib/produkty";
import { koniecTygodnia, kosztZapytania, poczatekTygodnia } from "../src/lib/plan-konta";
import { kredytyCzynnosci } from "../src/lib/przelicznik";
import { zakonczNiepowodzeniem } from "../src/routes/analyze";
import { OKRESY_DNI, uruchomRetencje } from "../src/lib/retencja";
import { mockFetch, bazaD1, dodajSprawe, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";
import { sesja, webhook, wiersz, wiersze, wywolaj, zdarzenie, ZGODY } from "./sprzedaz";
import { signJwt } from "../src/lib/auth";
import type { Env } from "../src/index";
import { existsSync } from "node:fs";
import path from "node:path";

// Przykład API ze strony /dla-firm leży w witrynie; wdrożenie Workera pakuje sam katalog worker, więc test zgodności go wtedy pomija.
const PLIK_PRZYKLADU = path.join(__dirname, "..", "..", "aplikacja", "src", "data", "przyklad-api-b2b.ts");

afterEach(() => vi.unstubAllGlobals());

const MB = 1024 * 1024;
const DOBA = 24 * 60 * 60 * 1000;
const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a]);

/** Mock R2 z treścią obiektów: put, get, head, list i delete. */
function mockR2() {
  const obiekty = new Map<string, { bajty: Uint8Array; typ: string; meta: Record<string, string> }>();
  const r2 = {
    put: async (klucz: string, tresc: ReadableStream | ArrayBuffer | string, opcje?: { httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> }) => {
      const bajty = new Uint8Array(await new Response(tresc as BodyInit).arrayBuffer());
      obiekty.set(klucz, { bajty, typ: opcje?.httpMetadata?.contentType ?? "", meta: opcje?.customMetadata ?? {} });
    },
    get: async (klucz: string) => {
      const o = obiekty.get(klucz);
      if (!o) return null;
      return { body: new Response(o.bajty).body, size: o.bajty.length, httpMetadata: { contentType: o.typ }, arrayBuffer: async () => o.bajty.slice().buffer };
    },
    head: async (klucz: string) => {
      const o = obiekty.get(klucz);
      return o ? { key: klucz, size: o.bajty.length, httpMetadata: { contentType: o.typ }, customMetadata: o.meta } : null;
    },
    list: async (opcje: { prefix?: string } = {}) => ({
      objects: [...obiekty].filter(([k]) => k.startsWith(opcje.prefix ?? "")).map(([key, o]) => ({ key, size: o.bajty.length })),
      truncated: false,
    }),
    delete: async (k: string | string[]) => { for (const x of Array.isArray(k) ? k : [k]) obiekty.delete(x); },
  };
  return { obiekty, r2: r2 as unknown as R2Bucket };
}

interface Swiat { db: BazaTestowa; env: Env; r2: ReturnType<typeof mockR2> }

function swiat(): Swiat {
  const db = bazaD1();
  const r2 = mockR2();
  mockFetch();
  return { db, r2, env: srodowisko(db, { FILES: r2.r2 }) };
}

async function zalozKonto(s: Swiat, email = "jan@example.com"): Promise<{ id: string; cookie: string }> {
  const id = crypto.randomUUID();
  const teraz = Date.now();
  s.db.surowa.prepare("INSERT INTO users (id, email, email_verified_at, terms_accepted_at, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(id, email, teraz, teraz, teraz);
  const jwt = await signJwt({ sub: id, email }, s.env.JWT_SECRET);
  return { id, cookie: `ek_session=${jwt}` };
}

const zadanie = (s: Swiat, sciezka: string, opcje: RequestInit = {}) => wywolaj(sciezka, opcje, s.db, s.env);
const jsonPost = (s: Swiat, sciezka: string, dane: unknown, naglowki: Record<string, string> = {}) =>
  zadanie(s, sciezka, { method: "POST", body: JSON.stringify(dane), headers: { "Content-Type": "application/json", ...naglowki } });

async function stan(s: Swiat, cookie: string) {
  return (await (await zadanie(s, "/konto/stan", { headers: { Cookie: cookie } })).json()) as {
    plan: { id: string; przestrzenB: number; zapytanAiTydzien: number; abonament: { okresMiesiecy: number } | null };
    przestrzen: { zajeteB: number; limitB: number; przekroczona: boolean };
    lexAi: Record<string, number | null>;
  };
}

async function kup(s: Swiat, cookie: string, produktId: string, dane: Record<string, unknown> = {}) {
  const odp = await jsonPost(s, "/produkty/zamow", { produkt: produktId, email: "inny@example.com", zgody: ZGODY, dane }, { Cookie: cookie });
  const tresc = await odp.json() as { zamowienieId: string; kwotaGr: number; token: string };
  const p = produkt(produktId)!;
  const zd = sesja(tresc.zamowienieId, produktId, {
    id: `cs_test_${tresc.zamowienieId.slice(0, 8)}`, amount_total: tresc.kwotaGr, currency: p.waluta,
    subscription: p.rodzaj === "abonament" ? `sub_${tresc.zamowienieId.slice(0, 6)}` : null,
  });
  const potwierdzenie = await webhook(zd, s.db);
  return { odp, tresc, zd, potwierdzenie };
}

const zuzyj = (s: Swiat, cookie: string, sekret = SEKRET_WORKERA) =>
  jsonPost(s, "/internal/lex-ai/zuzyj", { trasa: "asystent" }, { Cookie: cookie, "X-Worker-Secret": sekret });

function wgraj(s: Swiat, cookie: string, rozmiar: number, nazwa = "umowa.pdf", typ = "application/pdf") {
  const bajty = new Uint8Array(rozmiar);
  bajty.set(PDF);
  const fd = new FormData();
  fd.append("file", new File([bajty], nazwa, { type: typ }));
  return zadanie(s, "/konto/pliki", { method: "POST", body: fd, headers: { Cookie: cookie } });
}

// ─── Katalog: plany konta i kredyty ─────────────────────────────────────

describe("Katalog planów konta i kredytów", () => {
  it("ceny netto w EUR ze strony, brutto z VAT 23%; Konto Podstawowe płatne rocznie (12 × 4 € netto)", () => {
    expect(bruttoZNetto(400)).toBe(492);
    expect(PRODUKTY["konto-podstawowe"]).toMatchObject({ cenaNettoGr: 4_800, cenaGr: 5_904, okresMiesiecy: 12, rodzaj: "abonament", waluta: "eur" });
    expect(PRODUKTY["konto-premium"]).toMatchObject({ cenaNettoGr: 1_200, cenaGr: 1_476, okresMiesiecy: 1, waluta: "eur" });
    expect(PRODUKTY["konto-kancelaria"]).toMatchObject({ cenaNettoGr: 6_000, cenaGr: 7_380, okresMiesiecy: 1, waluta: "eur" });
  });

  it("przestrzeń i tygodniowy limit zapytań AI planów: 50 MB/3, 250 MB/10, 1 GB/40", () => {
    expect(PRODUKTY["konto-podstawowe"].konto).toEqual({ przestrzenB: 50 * MB, zapytanAiTydzien: 3 });
    expect(PRODUKTY["konto-premium"].konto).toEqual({ przestrzenB: 250 * MB, zapytanAiTydzien: 10 });
    expect(PRODUKTY["konto-kancelaria"].konto).toEqual({ przestrzenB: 1024 * MB, zapytanAiTydzien: 40 });
  });

  it("kredyty netto w EUR: 2 € za zapytanie jednorazowe, 6 € za 100 i 12 € za 200 kredytów, brutto z VAT 23%; zakup tylko z konta", () => {
    expect(PRODUKTY["kredyty-zapytanie"]).toMatchObject({ cenaNettoGr: 200, cenaGr: 246, waluta: "eur", kredyty: { saldo: "zapytania", ilosc: 1 } });
    expect(PRODUKTY["kredyty-100"]).toMatchObject({ cenaNettoGr: 600, cenaGr: 738, waluta: "eur", kredyty: { saldo: "kredyty", ilosc: 100 } });
    expect(PRODUKTY["kredyty-200"]).toMatchObject({ cenaNettoGr: 1_200, cenaGr: 1_476, waluta: "eur", kredyty: { saldo: "kredyty", ilosc: 200 } });
    for (const id of ["konto-podstawowe", "konto-premium", "konto-kancelaria", "kredyty-zapytanie", "kredyty-100", "kredyty-200"]) {
      expect(PRODUKTY[id].wymagaKonta).toBe(true);
    }
  });

  it("oferta nie ujawnia przelicznika kredytów", async () => {
    const s = swiat();
    const tekst = await (await zadanie(s, "/oferta/produkty")).text();
    expect(tekst).toContain("kredyty-100");
    expect(tekst).not.toMatch(/przelicznik|KREDYTOW_NA_ZAPYTANIE|kosztZapytania/);
  });
});

describe("Tydzień limitu zapytań AI (poniedziałek 00:00 czasu polskiego)", () => {
  it("lato (CEST) i zima (CET), także w tygodniu zmiany czasu", () => {
    expect(new Date(poczatekTygodnia(Date.UTC(2026, 9, 7, 12))).toISOString()).toBe("2026-10-04T22:00:00.000Z");
    expect(new Date(poczatekTygodnia(Date.UTC(2026, 9, 4, 22, 30))).toISOString()).toBe("2026-10-04T22:00:00.000Z");
    expect(new Date(poczatekTygodnia(Date.UTC(2026, 9, 4, 21, 59))).toISOString()).toBe("2026-09-27T22:00:00.000Z");
    expect(new Date(poczatekTygodnia(Date.UTC(2026, 9, 25, 12))).toISOString()).toBe("2026-10-18T22:00:00.000Z");
    expect(new Date(poczatekTygodnia(Date.UTC(2026, 9, 26, 10))).toISOString()).toBe("2026-10-25T23:00:00.000Z");
    expect(new Date(poczatekTygodnia(Date.UTC(2026, 10, 4, 12))).toISOString()).toBe("2026-11-01T23:00:00.000Z");
    expect(new Date(koniecTygodnia(Date.UTC(2026, 9, 25, 12))).toISOString()).toBe("2026-10-25T23:00:00.000Z");
  });
});

// ─── Zakup planu i kredytów ─────────────────────────────────────────────

describe("Zakup planu konta i kredytów", () => {
  it("bez sesji: 401 wymagane_konto, zamówienie nie powstaje", async () => {
    const s = swiat();
    const odp = await jsonPost(s, "/produkty/zamow", { produkt: "konto-premium", email: "jan@example.com", zgody: ZGODY });
    expect(odp.status).toBe(401);
    expect((await odp.json() as { kod: string }).kod).toBe("wymagane_konto");
    expect(wiersze(s.db, "SELECT id FROM zamowienia_produktow")).toHaveLength(0);
  });

  it("Konto Podstawowe: adres z sesji, kwota roczna brutto, kasa w trybie subskrypcji rocznej", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    const odp = await jsonPost(s, "/produkty/zamow", { produkt: "konto-podstawowe", email: "obcy@example.com", zgody: ZGODY }, { Cookie: cookie });
    expect(odp.status).toBe(200);
    const z = await odp.json() as { zamowienieId: string; token: string; kwotaGr: number };
    expect(z.kwotaGr).toBe(5_904);
    expect(wiersz(s.db, "SELECT email, user_id FROM zamowienia_produktow")).toEqual({ email: "jan@example.com", user_id: id });
    const dane = await zadanie(s, `/internal/produkty/zamowienie/${z.zamowienieId}?token=${z.token}`, { headers: { "X-Worker-Secret": SEKRET_WORKERA } });
    const kasa = await dane.json() as { opis: string };
    expect(kasa).toMatchObject({ ok: true, okres: "year", kwotaGr: 5_904, waluta: "eur", rodzaj: "abonament" });
    expect(kasa.opis.replace(/\u00a0/g, " ")).toMatch(/^Cena netto 48 € \+ VAT 23% 11,04 € = 59,04 € brutto · /);
  });

  it("opłacony plan zmienia przestrzeń i limit AI, ale nie jest abonamentem analiz", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    expect((await stan(s, cookie)).plan).toMatchObject({ id: "bezplatne", przestrzenB: 20 * MB, zapytanAiTydzien: 0 });
    const { potwierdzenie } = await kup(s, cookie, "konto-premium");
    expect(potwierdzenie.status).toBe(200);
    const st = await stan(s, cookie);
    expect(st.plan).toMatchObject({ id: "konto-premium", przestrzenB: 250 * MB, zapytanAiTydzien: 10 });
    expect(st.plan.abonament?.okresMiesiecy).toBe(1);
    expect(wiersz<{ limit_miesieczny: number; plan_analizy: string }>(s.db, "SELECT limit_miesieczny, plan_analizy FROM abonamenty"))
      .toEqual({ limit_miesieczny: 0, plan_analizy: "brak" });
    expect(await (await zadanie(s, "/abonament", { headers: { Cookie: cookie } })).json()).toEqual({ abonament: null, b2b: null });
    const analiza = await jsonPost(s, "/abonament/analiza", { kategoria: "windykacja", opis: "Opis sprawy dłuższy niż dwadzieścia znaków." }, { Cookie: cookie });
    expect(analiza.status).toBe(401);
  });

  it("plan roczny: opłacony do końca dwunastego miesiąca", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    await kup(s, cookie, "konto-podstawowe");
    const a = wiersz<{ okres_od: number; oplacony_do: number }>(s.db, "SELECT okres_od, oplacony_do FROM abonamenty");
    const od = new Date(a.okres_od);
    const do_ = new Date(a.oplacony_do);
    expect(do_.getUTCFullYear() * 12 + do_.getUTCMonth() - (od.getUTCFullYear() * 12 + od.getUTCMonth())).toBe(12);
  });

  it("drugi plan konta jest blokowany, abonament analiz dla tego samego adresu — nie", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s, "kancelaria@example.com");
    await kup(s, cookie, "konto-kancelaria");
    const drugi = await jsonPost(s, "/produkty/zamow", { produkt: "konto-premium", zgody: ZGODY }, { Cookie: cookie });
    expect(drugi.status).toBe(409);
    s.db.surowa.prepare("INSERT INTO produkty_ceny (produkt_id, cena_gr, waluta, ustawiono_at) VALUES ('pakiet-rodzinny', 4900, 'eur', ?)").run(Date.now());
    const analizy = await jsonPost(s, "/produkty/zamow", { produkt: "pakiet-rodzinny", email: "kancelaria@example.com", zgody: ZGODY });
    expect(analizy.status).toBe(200);
    expect(wiersze(s.db, "SELECT email FROM abonament_rezerwacje ORDER BY email")).toEqual([
      { email: "kancelaria@example.com" }, { email: "konto:kancelaria@example.com" },
    ]);
  });

  it("kredyty: dopisane raz mimo ponownej dostawy zdarzenia, pełny zwrot płatności je odejmuje", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    const { zd, tresc } = await kup(s, cookie, "kredyty-100");
    await webhook({ ...zd, id: "evt_ponowna" }, s.db);
    expect((await stan(s, cookie)).lexAi.kredyty).toBe(100);
    expect(wiersze(s.db, "SELECT zmiana FROM kredyty_ruchy WHERE user_id = ?", id)).toEqual([{ zmiana: 100 }]);
    const pi = wiersz<{ stripe_payment_intent: string | null }>(s.db, "SELECT stripe_payment_intent FROM zamowienia_produktow").stripe_payment_intent;
    await webhook(zdarzenie("charge.refunded", {
      id: "ch_1", amount: 738, amount_refunded: 738, refunded: true, payment_intent: pi, metadata: { zamowienieId: tresc.zamowienieId },
    }), s.db);
    expect((await stan(s, cookie)).lexAi.kredyty).toBe(0);
  });
});

// ─── Wyszukiwarka AI: limit tygodniowy, zapytania i kredyty ─────────────

describe("Zużycie zapytań wyszukiwarki AI", () => {
  it("wymaga sekretu witryny i sesji", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    expect((await zuzyj(s, cookie, "zly")).status).toBe(401);
    expect((await jsonPost(s, "/internal/lex-ai/zuzyj", {}, { "X-Worker-Secret": SEKRET_WORKERA })).status).toBe(401);
  });

  it("konto bezpłatne bez kredytów: 402 limit_wyczerpany", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    const odp = await zuzyj(s, cookie);
    expect(odp.status).toBe(402);
    expect((await odp.json() as { kod: string }).kod).toBe("limit_wyczerpany");
  });

  it("kolejność: limit planu, potem zapytania jednorazowe, potem kredyty; odpowiedzi nie ujawniają przelicznika", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    await kup(s, cookie, "konto-podstawowe");
    await kup(s, cookie, "kredyty-zapytanie");
    await kup(s, cookie, "kredyty-100");
    const zrodla: string[] = [];
    for (let i = 0; i < 4; i++) zrodla.push((await (await zuzyj(s, cookie)).json() as { zrodlo: string }).zrodlo);
    expect(zrodla).toEqual(["limit", "limit", "limit", "zapytania"]);
    const przed = (await stan(s, cookie)).lexAi;
    expect(przed).toMatchObject({ limitTygodniowy: 3, wykorzystaneWTygodniu: 3, zapytaniaJednorazowe: 0, kredyty: 100 });
    expect(Object.keys(przed).sort()).toEqual(["kredyty", "limitTygodniowy", "odnowienieAt", "wykorzystaneWTygodniu", "zapytaniaJednorazowe"]);
    const odp = await zuzyj(s, cookie);
    const tresc = await odp.text();
    expect(JSON.parse(tresc)).toMatchObject({ ok: true, zrodlo: "kredyty" });
    expect(Object.keys(JSON.parse(tresc)).sort()).toEqual(["id", "ok", "zrodlo"]);
    const po = (await stan(s, cookie)).lexAi.kredyty as number;
    expect(po).toBeLessThan(100);
    // Zwrot nieudanego zapytania przywraca saldo; drugi zwrot tego samego zapytania nic nie zmienia.
    const id = (JSON.parse(tresc) as { id: string }).id;
    const zwrot = () => jsonPost(s, "/internal/lex-ai/zwrot", { id }, { Cookie: cookie, "X-Worker-Secret": SEKRET_WORKERA });
    expect(await (await zwrot()).json()).toEqual({ ok: true });
    expect(await (await zwrot()).json()).toEqual({ ok: false });
    expect((await stan(s, cookie)).lexAi.kredyty).toBe(100);
  });

  it("saldo kredytów nie schodzi poniżej zera przy równoległych zapytaniach", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    await kup(s, cookie, "kredyty-100");
    const odpowiedzi = await Promise.all(Array.from({ length: 8 }, () => zuzyj(s, cookie)));
    const udane = odpowiedzi.filter((o) => o.status === 200).length;
    expect(udane).toBeGreaterThan(0);
    expect(udane).toBeLessThan(8);
    const saldo = wiersz<{ s: number }>(s.db, "SELECT SUM(zmiana) AS s FROM kredyty_ruchy WHERE user_id = ? AND saldo = 'kredyty'", id).s;
    expect(saldo).toBeGreaterThanOrEqual(0);
  });
});

// ─── Cennik B2B kredytowy: pakiety, analizy na kredyty, klucze API ──────

describe("Cennik B2B kredytowy", () => {
  const FIRMA = { firma: "Kancelaria Test" };
  const SPRAWA = { kategoria: "windykacja", opis: "Pozwany nie zapłacił faktury, sąd wydał nakaz zapłaty, chcemy wnieść sprzeciw." };
  const zCookie = (cookie: string) => ({ Cookie: cookie });
  const saldoKonta = (s: Swiat, userId: string) =>
    wiersz<{ s: number }>(s.db, "SELECT COALESCE(SUM(zmiana), 0) AS s FROM kredyty_ruchy WHERE user_id = ? AND saldo = 'kredyty'", userId).s;

  async function kontoB2B(s: Swiat, pakiet = "b2b-starter") {
    const konto = await zalozKonto(s, "kancelaria@example.com");
    const { potwierdzenie } = await kup(s, konto.cookie, pakiet, FIRMA);
    expect(potwierdzenie.status).toBe(200);
    return konto;
  }

  it("pakiety B2B to jednorazowe pakiety kredytów w EUR netto, bez limitu analiz i bez obietnic funkcji, których nie ma", () => {
    expect(PRODUKTY["b2b-starter"]).toMatchObject({ grupa: "b2b", rodzaj: "jednorazowy", cenaNettoGr: 30_000, cenaGr: 36_900, waluta: "eur", kredyty: { saldo: "kredyty", ilosc: 5_000 }, wymagaKonta: true });
    expect(PRODUKTY["b2b-professional"]).toMatchObject({ cenaNettoGr: 137_500, kredyty: { saldo: "kredyty", ilosc: 25_000 } });
    expect(PRODUKTY["b2b-enterprise"]).toMatchObject({ cenaNettoGr: 450_000, kredyty: { saldo: "kredyty", ilosc: 100_000 } });
    for (const id of ["b2b-starter", "b2b-professional", "b2b-enterprise"]) {
      const p = PRODUKTY[id];
      expect(p.abonament).toBeUndefined();
      expect(p.obsluga).toBeUndefined();
      expect(p.zakres.join(" ")).not.toMatch(/7-warstw|własny model|fine-tuning|on-premise|white-label|SLA|analiz miesięcznie|nielimitowane/i);
    }
    const cenaKredytu = (id: string) => PRODUKTY[id].cenaNettoGr! / PRODUKTY[id].kredyty!.ilosc;
    expect(cenaKredytu("b2b-starter")).toBeGreaterThan(cenaKredytu("b2b-professional"));
    expect(cenaKredytu("b2b-professional")).toBeGreaterThan(cenaKredytu("b2b-enterprise"));
  });

  it("przelicznik: na koncie B2B rozmowa kosztuje więcej niż omówienie wyników, na koncie prywatnym tyle samo (25)", () => {
    expect(kredytyCzynnosci("zapytanie")).toBe(25);
    expect(kredytyCzynnosci("rozmowa", "b2b")).toBeGreaterThan(kredytyCzynnosci("zapytanie", "b2b"));
    expect(kredytyCzynnosci("rozmowa", "prywatne")).toBe(25);
    expect(kredytyCzynnosci("pismo")).toBeGreaterThan(kredytyCzynnosci("analiza"));
    expect(kredytyCzynnosci("analiza-kompleksowa")).toBeGreaterThan(kredytyCzynnosci("pismo"));
    expect(kosztZapytania("kredyty", "rozmowa-doprecyzowanie", "b2b")).toBe(kredytyCzynnosci("rozmowa", "b2b"));
    expect(kosztZapytania("kredyty", "rozmowa")).toBe(25);
    expect(kosztZapytania("kredyty", "asystent", "b2b")).toBe(kredytyCzynnosci("zapytanie"));
    expect(kosztZapytania("zapytania", "rozmowa", "b2b")).toBe(1);
  });

  it("konto prywatne: rozmowa opłacana kredytami kosztuje 25 kredytów", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    await kup(s, cookie, "kredyty-100");
    const odp = await jsonPost(s, "/internal/lex-ai/zuzyj", { trasa: "rozmowa" }, { Cookie: cookie, "X-Worker-Secret": SEKRET_WORKERA });
    expect((await odp.json() as { zrodlo: string }).zrodlo).toBe("kredyty");
    expect(saldoKonta(s, id)).toBe(75);
  });

  it("zakup pakietu wymaga konta i nazwy firmy; opłacony dopisuje kredyty, panel pokazuje saldo bez przelicznika", async () => {
    const s = swiat();
    const bezKonta = await jsonPost(s, "/produkty/zamow", { produkt: "b2b-starter", email: "kancelaria@example.com", zgody: ZGODY, dane: FIRMA });
    expect(bezKonta.status).toBe(401);
    const { id, cookie } = await zalozKonto(s, "kancelaria@example.com");
    const bezFirmy = await jsonPost(s, "/produkty/zamow", { produkt: "b2b-starter", zgody: ZGODY, dane: {} }, zCookie(cookie));
    expect(bezFirmy.status).toBe(400);
    const { potwierdzenie } = await kup(s, cookie, "b2b-starter", FIRMA);
    expect(potwierdzenie.status).toBe(200);
    expect(saldoKonta(s, id)).toBe(5_000);
    expect(wiersz<{ n: number }>(s.db, "SELECT COUNT(*) AS n FROM abonamenty").n).toBe(0);
    const tekst = await (await zadanie(s, "/abonament", { headers: zCookie(cookie) })).text();
    expect(JSON.parse(tekst)).toEqual({ abonament: null, b2b: { kredyty: 5_000, klucze: [], maksKluczy: null } });
    expect(tekst).not.toMatch(/przelicznik|2500|2 500|kredytyCzynnosci/);
  });

  it("analiza na kredyty: obciążenie według zakresu, sprawa opłacona kredytami w pakiecie engine, brak kredytów 402", async () => {
    const s = swiat();
    const { id, cookie } = await kontoB2B(s);
    const odp = await jsonPost(s, "/abonament/analiza", { ...SPRAWA, zakres: "pismo" }, zCookie(cookie));
    expect(odp.status).toBe(200);
    const { caseId, kredyty } = await odp.json() as { caseId: string; kredyty: number };
    expect(kredyty).toBe(5_000 - kredytyCzynnosci("pismo"));
    expect(wiersz(s.db, "SELECT plan, platnosc, user_id, abonament_id FROM cases WHERE id = ?", caseId))
      .toMatchObject({ plan: "pro", platnosc: "kredyty", user_id: id, abonament_id: null });
    expect((await jsonPost(s, "/abonament/analiza", { ...SPRAWA, zakres: "zly" }, zCookie(cookie))).status).toBe(400);
    const drugie = await jsonPost(s, "/abonament/analiza", { ...SPRAWA, zakres: "kompleksowa" }, zCookie(cookie));
    expect(drugie.status).toBe(402);
    expect(await drugie.json()).toMatchObject({ kod: "brak_kredytow", kredyty: 5_000 - kredytyCzynnosci("pismo") });
    expect(saldoKonta(s, id)).toBe(5_000 - kredytyCzynnosci("pismo"));
  });

  it("konto bez pakietu B2B nie zleca analiz na kredyty, nawet z kredytami wyszukiwarki", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    await kup(s, cookie, "kredyty-200");
    expect((await jsonPost(s, "/abonament/analiza", SPRAWA, zCookie(cookie))).status).toBe(401);
  });

  it("analiza zakończona niepowodzeniem zwraca kredyty na konto raz", async () => {
    const s = swiat();
    const { id, cookie } = await kontoB2B(s);
    const { caseId } = await (await jsonPost(s, "/abonament/analiza", SPRAWA, zCookie(cookie))).json() as { caseId: string };
    expect(saldoKonta(s, id)).toBe(5_000 - kredytyCzynnosci("analiza"));
    s.db.surowa.prepare("UPDATE cases SET status = 'analyzing' WHERE id = ?").run(caseId);
    await zakonczNiepowodzeniem(caseId, s.env, "test");
    await zakonczNiepowodzeniem(caseId, s.env, "test");
    expect(saldoKonta(s, id)).toBe(5_000);
    expect(wiersze(s.db, "SELECT powod FROM kredyty_ruchy WHERE zapytanie_id = ? ORDER BY powod", caseId)).toEqual([{ powod: "analiza" }, { powod: "zwrot_analizy" }]);
  });

  it("klucz API konta B2B: Bearer zleca analizę, odczytuje wynik i saldo; po unieważnieniu 401; bez limitu liczby kluczy", async () => {
    const s = swiat();
    const { cookie } = await kontoB2B(s);
    const nowy = await (await jsonPost(s, "/abonament/klucz", { nazwa: "integracja" }, zCookie(cookie))).json() as { id: string; klucz: string };
    expect(JSON.stringify(wiersze(s.db, "SELECT * FROM konto_klucze_api"))).not.toContain(nowy.klucz);
    const bearer = { Authorization: `Bearer ${nowy.klucz}` };
    expect(await (await zadanie(s, "/v1/limity", { headers: bearer })).json()).toEqual({ kredyty: 5_000 });
    const utworzona = await jsonPost(s, "/v1/analizy", { ...SPRAWA, zakres: "analiza" }, bearer);
    expect(utworzona.status).toBe(200);
    const { caseId } = await utworzona.json() as { caseId: string };
    expect((await zadanie(s, `/v1/analizy/${caseId}`, { headers: bearer })).status).toBe(200);
    expect((await (await zadanie(s, "/v1/analizy", { headers: bearer })).json() as { analizy: unknown[] }).analizy).toHaveLength(1);
    expect(await (await zadanie(s, "/v1/limity", { headers: bearer })).json()).toEqual({ kredyty: 5_000 - kredytyCzynnosci("analiza") });
    expect((await jsonPost(s, "/abonament/klucz/uniewaznij", { id: nowy.id }, zCookie(cookie))).status).toBe(200);
    expect((await zadanie(s, "/v1/limity", { headers: bearer })).status).toBe(401);
    // Rejestr § 14 pkt 1: liczby aktywnych kluczy nie ograniczamy (dawniej piąty był ostatnim, szósty dawał 409).
    for (let i = 0; i < 7; i++) expect((await jsonPost(s, "/abonament/klucz", {}, zCookie(cookie))).status).toBe(200);
    expect(wiersze(s.db, "SELECT id FROM konto_klucze_api WHERE uniewazniono_at IS NULL")).toHaveLength(7);
  });

  it.skipIf(!existsSync(PLIK_PRZYKLADU))("przykład POST /v1/analizy ze strony /dla-firm przechodzi i zwraca te same pola (SALES-08)", async () => {
    const { ODPOWIEDZ_ANALIZY, PRZYKLAD_API, ZADANIE_ANALIZY } = await import("../../aplikacja/src/data/przyklad-api-b2b");
    const s = swiat();
    const { cookie } = await kontoB2B(s);
    const { klucz } = await (await jsonPost(s, "/abonament/klucz", { nazwa: "przyklad" }, zCookie(cookie))).json() as { klucz: string };
    const odp = await jsonPost(s, "/v1/analizy", ZADANIE_ANALIZY, { Authorization: `Bearer ${klucz}` });
    expect(odp.status).toBe(200);
    const tresc = await odp.json() as Record<string, unknown>;
    expect(Object.keys(tresc).sort()).toEqual(Object.keys(ODPOWIEDZ_ANALIZY).sort());
    expect({ status: tresc.status, zakres: tresc.zakres }).toEqual({ status: ODPOWIEDZ_ANALIZY.status, zakres: ODPOWIEDZ_ANALIZY.zakres });
    expect(PRZYKLAD_API).toContain("Authorization: Bearer ek_live_");
  });

  it("klucz API tylko dla konta z pakietem B2B; obcy i spoza wzorca odrzucane", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    const odp = await jsonPost(s, "/abonament/klucz", {}, zCookie(cookie));
    expect(odp.status).toBe(403);
    expect((await odp.json() as { kod: string }).kod).toBe("bez_api");
    expect((await zadanie(s, "/v1/limity", { headers: { Authorization: "Bearer cokolwiek" } })).status).toBe(401);
    expect((await zadanie(s, "/v1/limity", { headers: { Authorization: `Bearer ek_live_${"a".repeat(40)}` } })).status).toBe(401);
  });

  it("wyszukiwarka AI na kredytach B2B: rozmowa zużywa więcej kredytów niż omówienie, zwrot oddaje faktyczne obciążenie", async () => {
    const s = swiat();
    const { id, cookie } = await kontoB2B(s);
    const sekret = { Cookie: cookie, "X-Worker-Secret": SEKRET_WORKERA };
    const rozmowa = await (await jsonPost(s, "/internal/lex-ai/zuzyj", { trasa: "rozmowa" }, sekret)).json() as { id: string; zrodlo: string };
    expect(rozmowa.zrodlo).toBe("kredyty");
    expect(saldoKonta(s, id)).toBe(5_000 - kredytyCzynnosci("rozmowa"));
    await jsonPost(s, "/internal/lex-ai/zuzyj", { trasa: "asystent" }, sekret);
    expect(saldoKonta(s, id)).toBe(5_000 - kredytyCzynnosci("rozmowa") - kredytyCzynnosci("zapytanie"));
    expect(await (await jsonPost(s, "/internal/lex-ai/zwrot", { id: rozmowa.id }, sekret)).json()).toEqual({ ok: true });
    expect(saldoKonta(s, id)).toBe(5_000 - kredytyCzynnosci("zapytanie"));
  });
});

// ─── Przestrzeń konta ───────────────────────────────────────────────────

describe("Przestrzeń konta: pliki, notatki, limit planu", () => {
  it("plik w limicie: zapis, wykaz, pobranie i usunięcie; po usunięciu miejsce wraca", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    const odp = await wgraj(s, cookie, 2 * MB);
    expect(odp.status).toBe(200);
    const { id: plikId } = await odp.json() as { id: string };
    expect((await stan(s, cookie)).przestrzen).toMatchObject({ zajeteB: 2 * MB, limitB: 20 * MB });
    const wykaz = await (await zadanie(s, "/konto/pliki", { headers: { Cookie: cookie } })).json() as { pozycje: Array<{ id: string; rodzaj: string }> };
    expect(wykaz.pozycje).toEqual([expect.objectContaining({ id: plikId, rodzaj: "plik" })]);
    const pobranie = await zadanie(s, `/konto/pliki/${plikId}/pobierz`, { headers: { Cookie: cookie } });
    expect(pobranie.headers.get("Content-Disposition")).toContain("attachment");
    expect((await pobranie.arrayBuffer()).byteLength).toBe(2 * MB);
    expect([...s.r2.obiekty.keys()]).toEqual([`konto/${id}/${plikId}`]);
    expect((await zadanie(s, `/konto/pliki/${plikId}/usun`, { method: "POST", headers: { Cookie: cookie } })).status).toBe(200);
    expect(s.r2.obiekty.size).toBe(0);
    expect((await stan(s, cookie)).przestrzen.zajeteB).toBe(0);
  });

  it("konto bezpłatne: 20 MB; plik przekraczający wolne miejsce dostaje 413 brak_miejsca i nie trafia do R2", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    for (let i = 0; i < 2; i++) expect((await wgraj(s, cookie, 9 * MB)).status).toBe(200);
    const odp = await wgraj(s, cookie, 3 * MB);
    expect(odp.status).toBe(413);
    expect((await odp.json() as { kod: string }).kod).toBe("brak_miejsca");
    expect(s.r2.obiekty.size).toBe(2);
    expect(wiersze(s.db, "SELECT id FROM konto_pliki WHERE status = 'rezerwacja'")).toHaveLength(0);
  });

  it("plan Premium podnosi limit do 250 MB", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    await kup(s, cookie, "konto-premium");
    for (let i = 0; i < 3; i++) expect((await wgraj(s, cookie, 15 * MB)).status).toBe(200);
  });

  it("niedozwolony typ albo zawartość niezgodna z typem: 400", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    expect((await wgraj(s, cookie, 1024, "skrypt.html", "text/html")).status).toBe(400);
    const fd = new FormData();
    fd.append("file", new File([new TextEncoder().encode("to nie jest pdf")], "falsz.pdf", { type: "application/pdf" }));
    expect((await zadanie(s, "/konto/pliki", { method: "POST", body: fd, headers: { Cookie: cookie } })).status).toBe(400);
  });

  it("notatka z bazy LEX: zapis ze źródłem, zmiana treści, rozmiar liczony w bajtach UTF-8", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    const odp = await jsonPost(s, "/konto/notatki", { tytul: "Art. 415 KC", tresc: "Kto z winy swej wyrządził drugiemu szkodę…", zrodlo: { rodzaj: "przepis", akt: "KC", numer: "415" } }, { Cookie: cookie });
    expect(odp.status).toBe(200);
    const { id, rozmiar } = await odp.json() as { id: string; rozmiar: number };
    expect(rozmiar).toBe(new TextEncoder().encode("Art. 415 KC\n\nKto z winy swej wyrządził drugiemu szkodę…").length);
    expect(wiersz<{ zrodlo: string; rodzaj: string }>(s.db, "SELECT zrodlo, rodzaj FROM konto_pliki").rodzaj).toBe("notatka");
    expect((await jsonPost(s, `/konto/notatki/${id}`, { tresc: "Nowa treść notatki" }, { Cookie: cookie })).status).toBe(200);
    const tekst = await (await zadanie(s, `/konto/pliki/${id}/pobierz`, { headers: { Cookie: cookie } })).text();
    expect(tekst).toBe("Art. 415 KC\n\nNowa treść notatki");
  });

  it("cudzy plik: 404 przy pobraniu i usunięciu", async () => {
    const s = swiat();
    const a = await zalozKonto(s, "a@example.com");
    const b = await zalozKonto(s, "b@example.com");
    const { id } = await (await wgraj(s, a.cookie, 1024)).json() as { id: string };
    expect((await zadanie(s, `/konto/pliki/${id}/pobierz`, { headers: { Cookie: b.cookie } })).status).toBe(404);
    expect((await zadanie(s, `/konto/pliki/${id}/usun`, { method: "POST", headers: { Cookie: b.cookie } })).status).toBe(404);
    expect(s.r2.obiekty.size).toBe(1);
  });
});

describe("Pliki z przestrzeni w zleceniu analizy", () => {
  it("kopiuje plik do sprawy zgłoszonej na adres konta (token sprawy) i przypisuje sprawę do konta", async () => {
    const s = swiat();
    const { id: userId, cookie } = await zalozKonto(s);
    const { id: plikId } = await (await wgraj(s, cookie, 4096)).json() as { id: string };
    const caseId = dodajSprawe(s.db, { email: "jan@example.com", status: "pending", access_token: "a".repeat(64) });
    const odp = await jsonPost(s, "/konto/pliki/do-sprawy", { caseId, accessToken: "a".repeat(64), pliki: [plikId] }, { Cookie: cookie });
    expect(odp.status).toBe(200);
    const sprawa = wiersz<{ file_keys: string; file_count: number; file_bytes: number; user_id: string }>(s.db, "SELECT file_keys, file_count, file_bytes, user_id FROM cases WHERE id = ?", caseId);
    expect(sprawa).toMatchObject({ file_count: 1, file_bytes: 4096, user_id: userId });
    const [klucz] = JSON.parse(sprawa.file_keys) as string[];
    expect(klucz.startsWith(`${caseId}/`)).toBe(true);
    expect(s.r2.obiekty.get(klucz)?.bajty.length).toBe(4096);
  });

  it("zły token albo cudza sprawa: 403, nic nie jest kopiowane", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    const { id: plikId } = await (await wgraj(s, cookie, 4096)).json() as { id: string };
    const cudza = dodajSprawe(s.db, { email: "ktos@example.com", status: "pending", access_token: "b".repeat(64) });
    expect((await jsonPost(s, "/konto/pliki/do-sprawy", { caseId: cudza, accessToken: "b".repeat(64), pliki: [plikId] }, { Cookie: cookie })).status).toBe(403);
    const wlasna = dodajSprawe(s.db, { email: "jan@example.com", status: "pending", access_token: "c".repeat(64) });
    expect((await jsonPost(s, "/konto/pliki/do-sprawy", { caseId: wlasna, accessToken: "d".repeat(64), pliki: [plikId] }, { Cookie: cookie })).status).toBe(403);
    expect(s.r2.obiekty.size).toBe(1);
  });

  it("analiza już ruszyła: plik nie jest dołączany", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    const { id: plikId } = await (await wgraj(s, cookie, 4096)).json() as { id: string };
    const caseId = dodajSprawe(s.db, { email: "jan@example.com", status: "analyzing", access_token: "a".repeat(64) });
    const odp = await jsonPost(s, "/konto/pliki/do-sprawy", { caseId, accessToken: "a".repeat(64), pliki: [plikId] }, { Cookie: cookie });
    expect(odp.status).toBe(409);
  });
});

// ─── Analizy w przestrzeni konta i retencja ─────────────────────────────

describe("Analizy w przestrzeni konta a retencja treści spraw", () => {
  const zakonczona = (s: Swiat, userId: string, dni: number, wynik = '{"streszczenie":"wynik","pismo":{"petitum":"x"}}') =>
    dodajSprawe(s.db, {
      email: "jan@example.com", user_id: userId, status: "completed", result: wynik, answers: '{"opis":"dane"}',
      created_at: Date.now() - (dni + 1) * DOBA, updated_at: Date.now() - dni * DOBA,
    });

  it("zachowanie w przestrzeni: rozmiar liczony do limitu, lista spraw pokazuje stan i termin usunięcia", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    const zachowywana = zakonczona(s, id, 2);
    const druga = zakonczona(s, id, 3);
    expect((await zadanie(s, `/konto/sprawy/${zachowywana}/zachowaj`, { method: "POST", headers: { Cookie: cookie } })).status).toBe(200);
    expect((await stan(s, cookie)).przestrzen.zajeteB).toBeGreaterThan(0);
    const { cases } = await (await zadanie(s, "/users/me/cases", { headers: { Cookie: cookie } })).json() as { cases: Array<Record<string, unknown>> };
    const a = cases.find((c) => c.id === zachowywana)!;
    const b = cases.find((c) => c.id === druga)!;
    expect(a).toMatchObject({ w_przestrzeni: true, tresc_usuwana_po: null, ma_pismo: true });
    expect(b.w_przestrzeni).toBe(false);
    // Analizę konta retencja i tak zachowa w przestrzeni, więc lista nie podaje terminu usunięcia.
    expect(b.tresc_usuwana_po).toBeNull();
  });

  it("retencja: zakończona analiza potwierdzonego konta zostaje w przestrzeni także ponad limit planu, sprawa bez konta traci treść", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    const mala = zakonczona(s, id, 31);
    const duza = zakonczona(s, id, 32, JSON.stringify({ streszczenie: "x".repeat(21 * MB) }));
    const bezKonta = dodajSprawe(s.db, { status: "completed", result: '{"a":1}', created_at: Date.now() - 40 * DOBA, updated_at: Date.now() - 31 * DOBA });
    const raport = await uruchomRetencje(s.env, { tryb: "wykonaj" });
    expect(raport.kroki.tresc_spraw.zachowane).toBe(2);
    const odczyt = (c: string) => wiersz<{ result: string | null; konto_zachowane_at: number | null }>(s.db, "SELECT result, konto_zachowane_at FROM cases WHERE id = ?", c);
    expect(odczyt(mala).result).not.toBeNull();
    expect(odczyt(mala).konto_zachowane_at).not.toBeNull();
    expect(odczyt(duza).result).not.toBeNull();
    expect(odczyt(duza).konto_zachowane_at).not.toBeNull();
    expect(odczyt(bezKonta).result).toBeNull();
    // Przestrzeń ponad limitem: analizy zostają, a zapis nowych treści jest wstrzymany (Regulamin § 8d ust. 8).
    expect((await stan(s, cookie)).przestrzen.przekroczona).toBe(true);
    // Kolejny przebieg nie rusza analizy zachowanej w przestrzeni.
    await uruchomRetencje(s.env, { tryb: "wykonaj", teraz: Date.now() + 400 * DOBA });
    expect(odczyt(mala).result).not.toBeNull();
  });

  it("retencja: konto z niepotwierdzonym adresem (założone przy zakupie, bez logowania) nie chroni sprawy", async () => {
    const s = swiat();
    const userId = crypto.randomUUID();
    s.db.surowa.prepare("INSERT INTO users (id, email, terms_accepted_at, created_at) VALUES (?, 'nowy@example.com', ?, ?)")
      .run(userId, Date.now() - 40 * DOBA, Date.now() - 40 * DOBA);
    const sprawa = zakonczona(s, userId, 31);
    const raport = await uruchomRetencje(s.env, { tryb: "wykonaj" });
    expect(raport.kroki.tresc_spraw.zachowane ?? 0).toBe(0);
    expect(wiersz<{ result: string | null }>(s.db, "SELECT result FROM cases WHERE id = ?", sprawa).result).toBeNull();
  });

  it("lista spraw konta: zakończona analiza nie ma terminu usunięcia, zwolniona — ma", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    const sprawa = zakonczona(s, id, 5);
    const lista = async () => ((await (await zadanie(s, "/users/me/cases", { headers: { Cookie: cookie } })).json()) as { cases: Array<Record<string, unknown>> })
      .cases.find((c) => c.id === sprawa)!;
    expect((await lista()).tresc_usuwana_po).toBeNull();
    await zadanie(s, `/konto/sprawy/${sprawa}/zachowaj`, { method: "POST", headers: { Cookie: cookie } });
    await zadanie(s, `/konto/sprawy/${sprawa}/zwolnij`, { method: "POST", headers: { Cookie: cookie } });
    expect((await lista()).tresc_usuwana_po).toEqual(expect.any(Number));
    expect((await lista())).not.toHaveProperty("konto_zwolniona_at");
  });

  it("retencja w trybie próby niczego nie zmienia, a zwolnienie z przestrzeni przywraca 30-dniowy termin", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    const sprawa = zakonczona(s, id, 31);
    expect((await uruchomRetencje(s.env, { tryb: "proba" })).kroki.tresc_spraw.zachowane).toBe(1);
    expect(wiersz<{ konto_zachowane_at: number | null }>(s.db, "SELECT konto_zachowane_at FROM cases WHERE id = ?", sprawa).konto_zachowane_at).toBeNull();
    await zadanie(s, `/konto/sprawy/${sprawa}/zachowaj`, { method: "POST", headers: { Cookie: cookie } });
    const zwolnij = await zadanie(s, `/konto/sprawy/${sprawa}/zwolnij`, { method: "POST", headers: { Cookie: cookie } });
    expect(zwolnij.status).toBe(200);
    const w = wiersz<{ konto_zachowane_at: number | null; konto_bajty: number; updated_at: number }>(s.db, "SELECT konto_zachowane_at, konto_bajty, updated_at FROM cases WHERE id = ?", sprawa);
    expect(w.konto_zachowane_at).toBeNull();
    expect(w.konto_bajty).toBe(0);
    expect(Date.now() - w.updated_at).toBeLessThan(60_000);
  });

  it("przerwany zapis do przestrzeni (rezerwacja starsza niż doba) znika razem z obiektem R2", async () => {
    const s = swiat();
    const { id } = await zalozKonto(s);
    const stara = Date.now() - 2 * DOBA;
    s.db.surowa.prepare(`INSERT INTO konto_pliki (id, user_id, rodzaj, nazwa, typ, rozmiar, klucz, status, created_at, updated_at)
      VALUES ('r1', ?, 'plik', 'x.pdf', 'application/pdf', 10, ?, 'rezerwacja', ?, ?)`).run(id, `konto/${id}/r1`, stara, stara);
    await s.r2.r2.put(`konto/${id}/r1`, "abc");
    const raport = await uruchomRetencje(s.env, { tryb: "wykonaj" });
    expect(raport.kroki.rezerwacje_przestrzeni_konta).toMatchObject({ kandydaci: 1, zmienione: 1 });
    expect(s.r2.obiekty.size).toBe(0);
  });
});

describe("Retencja przestrzeni konta po nieopłaconym planie (decyzja z 10.10.2026)", () => {
  const teraz = Date.now();
  const przed = (dni: number) => teraz - dni * DOBA;

  function plan(s: Swiat, userId: string, status: string, oplaconyDo: number, pola: { zakonczono_at?: number } = {}) {
    s.db.surowa.prepare(`INSERT INTO abonamenty (id, zamowienie_id, user_id, email, produkt_id, status, plan_analizy, okres_od, oplacony_do,
        zakonczono_at, created_at, updated_at) VALUES (?, ?, ?, 'jan@example.com', 'konto-premium', ?, 'basic', ?, ?, ?, ?, ?)`)
      .run(crypto.randomUUID(), crypto.randomUUID(), userId, status, oplaconyDo - 30 * DOBA, oplaconyDo, pola.zakonczono_at ?? null,
        oplaconyDo - 30 * DOBA, oplaconyDo);
  }

  async function plikPrzestrzeni(s: Swiat, userId: string, nazwa: string, utworzono: number) {
    const id = crypto.randomUUID();
    s.db.surowa.prepare(`INSERT INTO konto_pliki (id, user_id, rodzaj, nazwa, typ, rozmiar, klucz, status, created_at, updated_at)
      VALUES (?, ?, 'plik', ?, 'application/pdf', 9, ?, 'gotowy', ?, ?)`).run(id, userId, nazwa, `konto/${userId}/${id}`, utworzono, utworzono);
    await s.r2.r2.put(`konto/${userId}/${id}`, "%PDF-1.4");
    return id;
  }

  function analiza(s: Swiat, userId: string, utworzono: number) {
    return dodajSprawe(s.db, {
      email: "jan@example.com", user_id: userId, status: "completed", result: '{"streszczenie":"wynik"}', answers: '{"opis":"dane"}',
      konto_zachowane_at: utworzono + DOBA, konto_bajty: 100, created_at: utworzono, updated_at: utworzono,
    });
  }

  const sprawa = (s: Swiat, id: string) =>
    wiersz<{ result: string | null; answers: string; konto_zachowane_at: number | null; user_id: string | null; email: string }>(
      s.db, "SELECT result, answers, konto_zachowane_at, user_id, email FROM cases WHERE id = ?", id);

  it("rezygnacja: 30 dni po końcu opłaconego okresu znika zawartość sprzed końca planu, treści dodane później zostają", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    plan(s, id, "rezygnacja", przed(40));
    const koniec = przed(40) + DOBA;
    const staryPlik = await plikPrzestrzeni(s, id, "umowa.pdf", przed(60));
    const nowyPlik = await plikPrzestrzeni(s, id, "nowy.pdf", przed(5));
    const staraAnaliza = analiza(s, id, przed(70));
    const nowaAnaliza = analiza(s, id, przed(10));

    const stanKonta = await stan(s, cookie) as unknown as { przestrzen: { koniecPlanuAt: number; usuwanaPo: number } };
    expect(stanKonta.przestrzen.koniecPlanuAt).toBe(koniec);
    expect(stanKonta.przestrzen.usuwanaPo).toBe(koniec + OKRESY_DNI.przestrzenPoPlanie * DOBA);

    const proba = await uruchomRetencje(s.env, { tryb: "proba", teraz });
    expect(proba.kroki.przestrzen_po_planie).toMatchObject({ kandydaci: 1, zmienione: 0, elementy: 2 });
    expect(wiersze(s.db, "SELECT id FROM konto_pliki WHERE user_id = ?", id)).toHaveLength(2);

    const raport = await uruchomRetencje(s.env, { tryb: "wykonaj", teraz });
    expect(raport.kroki.przestrzen_po_planie).toMatchObject({ kandydaci: 1, zmienione: 1, elementy: 2 });
    expect((wiersze(s.db, "SELECT id FROM konto_pliki WHERE user_id = ?", id) as Array<{ id: string }>).map((w) => w.id)).toEqual([nowyPlik]);
    expect(s.r2.obiekty.has(`konto/${id}/${staryPlik}`)).toBe(false);
    expect(s.r2.obiekty.has(`konto/${id}/${nowyPlik}`)).toBe(true);
    expect(sprawa(s, staraAnaliza)).toMatchObject({ result: null, answers: "{}", konto_zachowane_at: null, user_id: id });
    expect(sprawa(s, nowaAnaliza).result).not.toBeNull();
    // Konto zostaje (konto bezpłatne), a kolejny przebieg nie ma już czego usuwać.
    expect(wiersze(s.db, "SELECT 1 FROM users WHERE id = ?", id)).toHaveLength(1);
    expect((await uruchomRetencje(s.env, { tryb: "wykonaj", teraz })).kroki.przestrzen_po_planie.kandydaci).toBe(0);
  });

  it("przed upływem 30 dni od końca planu, przy planie aktywnym i przy planie przyznanym zawartość zostaje", async () => {
    const s = swiat();
    const swiezy = await zalozKonto(s, "a@example.com");
    plan(s, swiezy.id, "zakonczony", przed(50), { zakonczono_at: przed(20) });
    const aktywny = await zalozKonto(s, "b@example.com");
    plan(s, aktywny.id, "aktywny", teraz + 10 * DOBA);
    const przyznany = await zalozKonto(s, "c@example.com");
    plan(s, przyznany.id, "zakonczony", przed(90), { zakonczono_at: przed(80) });
    s.db.surowa.prepare("INSERT INTO konto_plany_przyznane (user_id, produkt_id, przyznano_at, updated_at) VALUES (?, 'konto-premium', ?, ?)")
      .run(przyznany.id, teraz, teraz);
    for (const k of [swiezy, aktywny, przyznany]) {
      await plikPrzestrzeni(s, k.id, "plik.pdf", przed(100));
      analiza(s, k.id, przed(100));
    }
    const raport = await uruchomRetencje(s.env, { tryb: "wykonaj", teraz });
    expect(raport.kroki.przestrzen_po_planie).toMatchObject({ kandydaci: 0, zmienione: 0 });
    expect(wiersze(s.db, "SELECT 1 FROM konto_pliki")).toHaveLength(3);
    expect(wiersze(s.db, "SELECT 1 FROM cases WHERE result IS NOT NULL")).toHaveLength(3);
  });

  it("zaległość: termin biegnie od terminu płatności (bez karencji); konto bez planu płatnego (bezpłatne) nie traci zawartości", async () => {
    const s = swiat();
    const zalegly = await zalozKonto(s, "z@example.com");
    plan(s, zalegly.id, "zalegly", przed(40));
    const bezplatne = await zalozKonto(s, "f@example.com");
    for (const k of [zalegly, bezplatne]) await plikPrzestrzeni(s, k.id, "plik.pdf", przed(100));
    // Bez karencji: dostęp ustał w terminie płatności 40 dni temu, więc 30 dni już minęło.
    const raport = await uruchomRetencje(s.env, { tryb: "wykonaj", teraz });
    expect(raport.kroki.przestrzen_po_planie).toMatchObject({ kandydaci: 1, zmienione: 1 });
    expect(wiersze(s.db, "SELECT 1 FROM konto_pliki WHERE user_id = ?", zalegly.id)).toHaveLength(0);
    expect(wiersze(s.db, "SELECT 1 FROM konto_pliki WHERE user_id = ?", bezplatne.id)).toHaveLength(1);
    // 25 dni po terminie płatności (plan opłacony do 25 dni temu) — jeszcze nie; użytkownik może wznowić plan.
    const s2 = swiat();
    const k2 = await zalozKonto(s2);
    plan(s2, k2.id, "zalegly", przed(25));
    await plikPrzestrzeni(s2, k2.id, "plik.pdf", przed(100));
    expect((await uruchomRetencje(s2.env, { tryb: "wykonaj", teraz })).kroki.przestrzen_po_planie.kandydaci).toBe(0);
  });
});

describe("Usunięcie konta a przestrzeń i kredyty", () => {
  it("usuwa pliki przestrzeni z R2, wpisy przestrzeni, kredyty i zapytania AI", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    await wgraj(s, cookie, 4096);
    await kup(s, cookie, "kredyty-100");
    await zuzyj(s, cookie);
    const odp = await zadanie(s, "/users/me/usun", { method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json" }, body: "{}" });
    expect(odp.status).toBe(200);
    expect(s.r2.obiekty.size).toBe(0);
    for (const tabela of ["konto_pliki", "kredyty_ruchy", "lex_ai_zapytania"]) {
      expect(wiersze(s.db, `SELECT 1 FROM ${tabela} WHERE user_id = ?`, id)).toHaveLength(0);
    }
  });

  it("aktywny plan konta nie blokuje usunięcia konta (rejestr § 13.2 pkt 1, § 14 pkt 1)", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    await kup(s, cookie, "konto-premium");
    expect((await zadanie(s, "/users/me/usun", {
      method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json" }, body: "{}",
    })).status).toBe(200);
    expect(wiersze(s.db, "SELECT 1 FROM kredyty_ruchy WHERE user_id = ?", id)).toHaveLength(0);
  });
});
