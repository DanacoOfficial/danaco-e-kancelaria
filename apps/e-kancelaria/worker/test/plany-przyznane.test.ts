// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { planUzytkownika } from "../src/lib/plan-konta";
import { mockFetch, bazaD1, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";
import { webhook, sesja, wiersz, wiersze, wywolaj, ZGODY } from "./sprzedaz";
import { signJwt } from "../src/lib/auth";
import { CENA_EKSPORTU_NETTO_GR, produkt } from "../src/lib/produkty";
import type { Env } from "../src/index";

afterEach(() => vi.unstubAllGlobals());

const MB = 1024 * 1024;
const SQL_KONT = readFileSync(path.join(__dirname, "..", "src", "db", "jednorazowe", "2026-10-09-konta-wlasciciela.sql"), "utf8");

interface Swiat { db: BazaTestowa; env: Env }

function swiat(): Swiat {
  const db = bazaD1();
  return { db, env: srodowisko(db) };
}

async function zalozKonto(s: Swiat, email = "jan@example.com"): Promise<{ id: string; cookie: string }> {
  const id = crypto.randomUUID();
  const teraz = Date.now();
  s.db.surowa.prepare("INSERT INTO users (id, email, email_verified_at, terms_accepted_at, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(id, email, teraz, teraz, teraz);
  return { id, cookie: `ek_session=${await signJwt({ sub: id, email }, s.env.JWT_SECRET)}` };
}

async function cookieKonta(s: Swiat, email: string): Promise<{ id: string; cookie: string }> {
  const { id } = wiersz<{ id: string }>(s.db, "SELECT id FROM users WHERE email = ?", email);
  return { id, cookie: `ek_session=${await signJwt({ sub: id, email }, s.env.JWT_SECRET)}` };
}

function przyznaj(s: Swiat, userId: string, produktId: string, limit: number | null) {
  s.db.surowa.prepare(
    "INSERT INTO konto_plany_przyznane (user_id, produkt_id, zapytan_ai_tydzien, powod, przyznano_at, updated_at) VALUES (?, ?, ?, 'test', 1, 1)",
  ).run(userId, produktId, limit);
}

const zadanie = (s: Swiat, sciezka: string, opcje: RequestInit = {}) => wywolaj(sciezka, opcje, s.db, s.env);
const jsonPost = (s: Swiat, sciezka: string, dane: unknown, naglowki: Record<string, string> = {}) =>
  zadanie(s, sciezka, { method: "POST", body: JSON.stringify(dane), headers: { "Content-Type": "application/json", ...naglowki } });

async function stan(s: Swiat, cookie: string) {
  return (await (await zadanie(s, "/konto/stan", { headers: { Cookie: cookie } })).json()) as {
    plan: { id: string; przestrzenB: number; zapytanAiTydzien: number; przyznany: boolean; abonament: unknown };
    przestrzen: { limitB: number };
    lexAi: { limitTygodniowy: number };
  };
}

describe("Plan przyznany przez Operatora", () => {
  it("nadaje plan bez płatności i bez terminu, z własnym limitem zapytań AI", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    przyznaj(s, id, "konto-kancelaria", 100);
    const st = await stan(s, cookie);
    expect(st.plan).toMatchObject({ id: "konto-kancelaria", przestrzenB: 1024 * MB, zapytanAiTydzien: 100, przyznany: true, abonament: null });
    expect(st.przestrzen.limitB).toBe(1024 * MB);
    expect(st.lexAi.limitTygodniowy).toBe(100);
    // Za dziesięć lat przydział nadal działa.
    const zaDekade = await planUzytkownika(s.env, id, Date.now() + 3650 * 24 * 3600 * 1000);
    expect(zaDekade).toMatchObject({ dostep: true, przyznany: true, plan: { id: "konto-kancelaria", zapytanAiTydzien: 100 } });
  });

  it("bez nadpisania limitu obowiązuje limit planu; nieznany produkt w przydziale jest pomijany", async () => {
    const s = swiat();
    const a = await zalozKonto(s, "a@example.com");
    const b = await zalozKonto(s, "b@example.com");
    przyznaj(s, a.id, "konto-premium", null);
    przyznaj(s, b.id, "konto-nieistniejace", 50);
    expect((await stan(s, a.cookie)).plan).toMatchObject({ id: "konto-premium", zapytanAiTydzien: 10, przyznany: true });
    expect((await stan(s, b.cookie)).plan).toMatchObject({ id: "bezplatne", zapytanAiTydzien: 0, przyznany: false });
  });

  it("limit z przydziału rozlicza zapytania wyszukiwarki AI", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    przyznaj(s, id, "konto-premium", 2);
    const zuzyj = () => jsonPost(s, "/internal/lex-ai/zuzyj", { trasa: "asystent" }, { Cookie: cookie, "X-Worker-Secret": SEKRET_WORKERA });
    expect((await (await zuzyj()).json() as { zrodlo: string }).zrodlo).toBe("limit");
    expect((await (await zuzyj()).json() as { zrodlo: string }).zrodlo).toBe("limit");
    expect((await zuzyj()).status).toBe(402);
  });

  it("ma pierwszeństwo przed opłaconym planem i nie jest abonamentem", async () => {
    mockFetch();
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    const odp = await jsonPost(s, "/produkty/zamow", { produkt: "konto-podstawowe", zgody: ZGODY }, { Cookie: cookie });
    const t = await odp.json() as { zamowienieId: string; kwotaGr: number };
    await webhook(sesja(t.zamowienieId, "konto-podstawowe", {
      id: "cs_test_przydzial", amount_total: t.kwotaGr, currency: produkt("konto-podstawowe")!.waluta, subscription: "sub_przydzial",
    }), s.db);
    expect((await stan(s, cookie)).plan.id).toBe("konto-podstawowe");
    przyznaj(s, id, "konto-kancelaria", 100);
    expect((await stan(s, cookie)).plan).toMatchObject({ id: "konto-kancelaria", przyznany: true, abonament: null });
    expect(wiersze(s.db, "SELECT 1 FROM abonamenty WHERE produkt_id = 'konto-kancelaria'")).toHaveLength(0);
  });

  it("usunięcie konta usuwa przydział", async () => {
    mockFetch();
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    przyznaj(s, id, "konto-premium", 20);
    const odp = await zadanie(s, "/users/me/usun", { method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json" }, body: "{}" });
    expect(odp.status).toBe(200);
    expect(wiersze(s.db, "SELECT 1 FROM konto_plany_przyznane WHERE user_id = ?", id)).toHaveLength(0);
  });
});

describe("Jednorazowy plik SQL: konta właściciela", () => {
  it("tworzy oba konta z potwierdzonym adresem, rolami i przydziałami; drugie wykonanie nic nie dubluje", async () => {
    const s = swiat();
    s.db.surowa.exec(SQL_KONT);
    s.db.surowa.exec(SQL_KONT);
    expect(wiersze(s.db, "SELECT email, rola, email_verified_at IS NOT NULL AS potwierdzony FROM users ORDER BY email")).toEqual([
      { email: "dnaharnowicz@danaco-group.pl", rola: "admin", potwierdzony: 1 },
      { email: "tomasz.nah@gmail.com", rola: "klient", potwierdzony: 1 },
    ]);
    expect(wiersze(s.db, `SELECT u.email, p.produkt_id, p.zapytan_ai_tydzien FROM konto_plany_przyznane p
      JOIN users u ON u.id = p.user_id ORDER BY u.email`)).toEqual([
      { email: "dnaharnowicz@danaco-group.pl", produkt_id: "konto-kancelaria", zapytan_ai_tydzien: 100 },
      { email: "tomasz.nah@gmail.com", produkt_id: "konto-premium", zapytan_ai_tydzien: 20 },
    ]);
    const admin = await cookieKonta(s, "dnaharnowicz@danaco-group.pl");
    expect(admin.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect((await stan(s, admin.cookie)).plan).toMatchObject({ id: "konto-kancelaria", przestrzenB: 1024 * MB, zapytanAiTydzien: 100 });
    const gosc = await cookieKonta(s, "tomasz.nah@gmail.com");
    expect((await stan(s, gosc.cookie)).plan).toMatchObject({ id: "konto-premium", przestrzenB: 250 * MB, zapytanAiTydzien: 20 });
  });

  it("istniejące konto zachowuje identyfikator, a adres zostaje potwierdzony", () => {
    const s = swiat();
    s.db.surowa.prepare("INSERT INTO users (id, email, terms_accepted_at, created_at, rola) VALUES ('u-gosc', 'tomasz.nah@gmail.com', 1, 1, 'admin')").run();
    s.db.surowa.exec(SQL_KONT);
    expect(wiersz(s.db, "SELECT id, rola, email_verified_at IS NOT NULL AS potwierdzony FROM users WHERE email = 'tomasz.nah@gmail.com'"))
      .toEqual({ id: "u-gosc", rola: "klient", potwierdzony: 1 });
    expect(wiersz(s.db, "SELECT produkt_id FROM konto_plany_przyznane WHERE user_id = 'u-gosc'")).toEqual({ produkt_id: "konto-premium" });
  });
});

describe("Zamówienie eksportu danych konta", () => {
  it("wymaga sesji i zgody na płatność", async () => {
    mockFetch();
    const s = swiat();
    expect((await jsonPost(s, "/konto/eksport-danych", { zgodaNaPlatnosc: true })).status).toBe(401);
    const { cookie } = await zalozKonto(s);
    const bez = await jsonPost(s, "/konto/eksport-danych", { zgodaNaPlatnosc: false }, { Cookie: cookie });
    expect(bez.status).toBe(400);
    expect((await bez.json() as { kod: string }).kod).toBe("brak_zgody");
  });

  it("wysyła zgłoszenie z adresem konta do obsługi serwisu, z odpowiedzią do klienta", async () => {
    const wywolania = mockFetch();
    const s = swiat();
    const { cookie } = await zalozKonto(s, "klient@example.com");
    const odp = await jsonPost(s, "/konto/eksport-danych", { zgodaNaPlatnosc: true, uwagi: "Proszę o <b>ZIP</b>", email: "obcy@example.com" }, { Cookie: cookie });
    expect(odp.status).toBe(200);
    const mail = wywolania.filter((w) => w.adres.startsWith("https://api.resend.com/"));
    expect(mail).toHaveLength(1);
    const tresc = JSON.parse(mail[0].cialo) as { to: string[]; reply_to: string; subject: string; html: string };
    expect(tresc.to).toEqual(["support@e-kancelaria.app"]);
    expect(tresc.reply_to).toBe("klient@example.com");
    expect(tresc.subject).toContain("klient@example.com");
    expect(tresc.html).not.toContain("obcy@example.com");
    expect(tresc.html).toContain("&lt;b&gt;ZIP&lt;/b&gt;");
    expect(tresc.html.replace(/\u00a0/g, " ")).toContain("499 zł netto + VAT 23%");
    expect(CENA_EKSPORTU_NETTO_GR).toBe(49_900);
  });
});
