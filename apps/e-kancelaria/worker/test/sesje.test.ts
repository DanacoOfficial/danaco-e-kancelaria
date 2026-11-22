// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { authenticate, signJwt } from "../src/lib/auth";
import { bazaD1, dodajSprawe, kontekst, srodowisko, type BazaTestowa } from "./mocks";

let licznikIp = 0;
const noweIp = () => `203.0.113.${++licznikIp}`;

async function zapytaj(sciezka: string, db: BazaTestowa, opcje: RequestInit = {}) {
  const naglowki = new Headers(opcje.headers);
  naglowki.set("cf-connecting-ip", noweIp());
  const ctx = kontekst();
  const odp = await worker.fetch(
    new Request(`https://api.e-kancelaria.app${sciezka}`, { ...opcje, headers: naglowki }),
    srodowisko(db), ctx as unknown as ExecutionContext,
  );
  await ctx.dokoncz();
  return odp;
}

function dodajUzytkownika(db: BazaTestowa, id = crypto.randomUUID(), email = "wlasciciel@example.com") {
  const teraz = Date.now();
  db.surowa.prepare("INSERT INTO users (id, email, email_verified_at, terms_accepted_at, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(id, email, teraz, teraz, teraz);
  return { id, email };
}

const JWT_SECRET = "0".repeat(64);
const ciasteczko = (jwt: string) => ({ Cookie: `ek_session=${jwt}` });

afterEach(() => vi.useRealTimers());

describe("Sesje: unieważnianie po stronie serwera (BEZ-9)", () => {
  it("wylogowanie unieważnia ciasteczko, także skopiowane", async () => {
    const db = bazaD1();
    const u = dodajUzytkownika(db);
    const jwt = await signJwt({ sub: u.id, email: u.email }, JWT_SECRET);
    const stan = async () => (await (await zapytaj("/auth/stan", db, { headers: ciasteczko(jwt) })).json() as { zalogowany: boolean }).zalogowany;

    expect(await stan()).toBe(true);
    const wylogowanie = await zapytaj("/auth/logout", db, { method: "POST", headers: ciasteczko(jwt) });
    expect(wylogowanie.status).toBe(200);
    expect(await stan()).toBe(false);
  });

  it("sesja wystawiona po unieważnieniu działa", async () => {
    const db = bazaD1();
    const u = dodajUzytkownika(db);
    const stary = await signJwt({ sub: u.id, email: u.email }, JWT_SECRET);
    const iat = JSON.parse(atob(stary.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).iat as number;
    db.surowa.prepare("UPDATE users SET sesje_od = ? WHERE id = ?").run(iat, u.id);
    const request = (jwt: string) => new Request("https://x.test/", { headers: ciasteczko(jwt) });
    expect(await authenticate(request(stary), JWT_SECRET, db as unknown as D1Database)).toBeNull();
    db.surowa.prepare("UPDATE users SET sesje_od = ? WHERE id = ?").run(iat - 1, u.id);
    expect(await authenticate(request(stary), JWT_SECRET, db as unknown as D1Database)).not.toBeNull();
  });

  it("błąd odczytu sesje_od odmawia sesji: unieważnienia nie da się potwierdzić (SEC-02)", async () => {
    const baza = { prepare: () => { throw new Error("no such column: sesje_od"); } } as unknown as D1Database;
    const jwt = await signJwt({ sub: "u1", email: "a@b.pl" }, JWT_SECRET);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const sesja = await authenticate(new Request("https://x.test/", { headers: ciasteczko(jwt) }), JWT_SECRET, baza);
    expect(sesja).toBeNull();
  });

  it("JWT konta, którego nie ma w bazie, nie daje sesji (SEC-02)", async () => {
    const db = bazaD1();
    const jwt = await signJwt({ sub: "nie-ma-takiego", email: "a@b.pl" }, JWT_SECRET);
    const sesja = await authenticate(new Request("https://x.test/", { headers: ciasteczko(jwt) }), JWT_SECRET, db as unknown as D1Database);
    expect(sesja).toBeNull();
  });

  it("nieudany zapis unieważnienia: wylogowanie czyści ciasteczko, ale nie ogłasza sukcesu (SEC-02)", async () => {
    const db = bazaD1();
    const u = dodajUzytkownika(db);
    const jwt = await signJwt({ sub: u.id, email: u.email }, JWT_SECRET);
    const zepsuta = { ...db, prepare: (sql: string) => {
      if (sql.startsWith("UPDATE users SET sesje_od")) throw new Error("D1 chwilowo niedostępna");
      return db.prepare(sql);
    } };
    vi.spyOn(console, "error").mockImplementation(() => {});
    const ctx = kontekst();
    const odp = await worker.fetch(new Request("https://api.e-kancelaria.app/auth/logout", {
      method: "POST", headers: { ...ciasteczko(jwt), "cf-connecting-ip": noweIp() },
    }), srodowisko(zepsuta as unknown as BazaTestowa), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
    expect(odp.status).toBe(503);
    expect((await odp.json() as { ok: boolean }).ok).toBe(false);
    expect(odp.headers.get("Set-Cookie")).toContain("Max-Age=0");
  });

  it("uszkodzone kodowanie ciasteczka to brak sesji, nie błąd serwera", async () => {
    const db = bazaD1();
    const odp = await zapytaj("/auth/stan", db, { headers: { Cookie: "ek_session=%E0%A4%A" } });
    expect(odp.status).toBe(200);
    expect(await odp.json()).toEqual({ zalogowany: false });
  });

  it("zwykła sesja bez wylogowania pozostaje ważna", async () => {
    const db = bazaD1();
    const u = dodajUzytkownika(db);
    const jwt = await signJwt({ sub: u.id, email: u.email }, JWT_SECRET);
    const odp = await zapytaj("/auth/stan", db, { headers: ciasteczko(jwt) });
    expect((await odp.json() as { zalogowany: boolean }).zalogowany).toBe(true);
  });
});

describe("Wynik sprawy: bez dostępu po samym identyfikatorze (BEZ-8)", () => {
  const wynik = JSON.stringify({ findings: ["ustalenie"] });

  it("stara sprawa bez tokenu nie oddaje wyniku anonimowi", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "completed", result: wynik, access_token: null });
    const odp = await zapytaj(`/cases/${id}`, db);
    expect(odp.status).toBe(401);
    const zTokenem = await zapytaj(`/cases/${id}?token=cokolwiek`, db);
    expect(zTokenem.status).toBe(401);
  });

  it("stara sprawa bez tokenu jest dostępna dla zalogowanego właściciela", async () => {
    const db = bazaD1();
    const u = dodajUzytkownika(db);
    const id = dodajSprawe(db, { status: "completed", result: wynik, access_token: null, user_id: u.id });
    const jwt = await signJwt({ sub: u.id, email: u.email }, JWT_SECRET);
    const odp = await zapytaj(`/cases/${id}`, db, { headers: ciasteczko(jwt) });
    expect(odp.status).toBe(200);
    expect((await odp.json() as { status: string }).status).toBe("completed");
  });

  it("sprawa z tokenem działa jak dotąd: zły token 403, właściwy 200", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "completed", result: wynik, access_token: "token-dostepu" });
    expect((await zapytaj(`/cases/${id}?token=zly-token-dostepu`, db)).status).toBe(403);
    expect((await zapytaj(`/cases/${id}?token=token-dostepu`, db)).status).toBe(200);
  });
});
