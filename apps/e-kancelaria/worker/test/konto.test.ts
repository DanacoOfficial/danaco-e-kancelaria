// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { signJwt } from "../src/lib/auth";
import { mockFetch, bazaD1, dodajSprawe, kontekst, srodowisko, type BazaTestowa } from "./mocks";

afterEach(() => vi.unstubAllGlobals());

let licznikIp = 0;
const noweIp = () => `192.0.2.${200 + ++licznikIp % 50}`;
const TAJNY = "0".repeat(64);

function dodajKonto(db: BazaTestowa, id: string, email: string) {
  db.surowa.prepare("INSERT INTO users (id, email, terms_accepted_at, created_at) VALUES (?, ?, ?, ?)")
    .run(id, email, Date.now(), Date.now());
}

const magazynPusty = { list: async () => ({ objects: [], truncated: false }), delete: async () => {} } as unknown as R2Bucket;

async function zapytaj(db: BazaTestowa, sciezka: string, jwt: string, opcje: RequestInit = {}) {
  const ctx = kontekst();
  const odp = await worker.fetch(new Request(`https://api.e-kancelaria.app${sciezka}`, {
    ...opcje, headers: { Cookie: `ek_session=${jwt}`, "cf-connecting-ip": noweIp(), ...(opcje.headers as Record<string, string>) },
  }), srodowisko(db, { FILES: magazynPusty }), ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
  return odp;
}

describe("Sesja usuniętego konta (WORKER-DANE-5)", () => {
  it("po usunięciu konta ta sama sesja nie liczy się jako zalogowanie ani nie pozwala zmienić adresu", async () => {
    const db = bazaD1();
    dodajKonto(db, "konto-1", "klient@example.com");
    dodajSprawe(db, { user_id: "konto-1", email: "klient@example.com" });
    const jwt = await signJwt({ sub: "konto-1", email: "klient@example.com" }, TAJNY);
    mockFetch();

    const stanPrzed = await (await zapytaj(db, "/auth/stan", jwt)).json();
    expect(stanPrzed).toEqual({ zalogowany: true });

    const usuniecie = await zapytaj(db, "/users/me/usun", jwt, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    expect(usuniecie.status).toBe(200);
    expect(usuniecie.headers.get("Set-Cookie")).toContain("ek_session=; ");

    expect(await (await zapytaj(db, "/auth/stan", jwt)).json()).toEqual({ zalogowany: false });
    expect((await zapytaj(db, "/users/me", jwt)).status).toBe(401);
    const zmiana = await zapytaj(db, "/users/me/zmien-email", jwt, { method: "POST", body: JSON.stringify({ email: "nowy@example.com" }) });
    expect(zmiana.status).toBe(401);
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM magic_links WHERE purpose = 'email-change'").get()).toEqual({ n: 0 });
  });

  it("aktywne konto zmienia adres jak dotąd", async () => {
    const db = bazaD1();
    dodajKonto(db, "konto-2", "klient2@example.com");
    const jwt = await signJwt({ sub: "konto-2", email: "klient2@example.com" }, TAJNY);
    mockFetch();
    const zmiana = await zapytaj(db, "/users/me/zmien-email", jwt, { method: "POST", body: JSON.stringify({ email: "nowy2@example.com" }) });
    expect(zmiana.status).toBe(200);
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM magic_links WHERE purpose = 'email-change'").get()).toEqual({ n: 1 });
  });

  it("sesja nieistniejącego konta nie jest zalogowaniem", async () => {
    const jwt = await signJwt({ sub: "nie-ma-takiego", email: "x@example.com" }, TAJNY);
    expect(await (await zapytaj(bazaD1(), "/auth/stan", jwt)).json()).toEqual({ zalogowany: false });
  });

  it("usunięcie konta anonimizuje adres, odpowiedzi i powiązanie sprawy z kontem", async () => {
    const db = bazaD1();
    dodajKonto(db, "konto-3", "klient3@example.com");
    const id = dodajSprawe(db, { user_id: "konto-3", email: "klient3@example.com", answers: '{"opis":"dane osobowe"}' });
    const jwt = await signJwt({ sub: "konto-3", email: "klient3@example.com" }, TAJNY);
    mockFetch();
    await zapytaj(db, "/users/me/usun", jwt, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const sprawa = db.surowa.prepare("SELECT email, answers, user_id FROM cases WHERE id = ?").get(id) as Record<string, unknown>;
    expect(String(sprawa.email)).toMatch(/@e-kancelaria\.invalid$/);
    expect(sprawa.answers).toBe("{}");
    expect(sprawa.user_id).toBeNull();
  });
});
