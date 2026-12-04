// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Strefa klienta pod login.e-kancelaria.app: CORS i kontrola pochodzenia (SEC-01) dla subdomeny, odsyłacze
 * w wiadomościach i adresy powrotu po potwierdzeniu odsyłacza logowania.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256Hex, signJwt } from "../src/lib/auth";
import { adresPowrotu, DOZWOLONE_POCHODZENIA } from "../src/lib/pochodzenie";
import { mockFetch, bazaD1, type BazaTestowa } from "./mocks";
import { post, wiersz, wywolaj } from "./sprzedaz";

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const STREFA = "https://login.e-kancelaria.app";
const JWT = "0".repeat(64);

function dodajKonto(db: BazaTestowa, id: string, email: string) {
  db.surowa.prepare("INSERT INTO users (id, email, email_verified_at, terms_accepted_at, created_at) VALUES (?, ?, 1, 1, 1)").run(id, email);
}

async function zalogujOdsylaczem(db: BazaTestowa, powrot?: string) {
  await post("/auth/request-link", { email: "jan@example.com", purpose: "login", ...(powrot ? { powrot } : {}) }, db, { Origin: STREFA });
  db.surowa.prepare("UPDATE magic_links SET token_hash = ?").run(await sha256Hex("token-strefy"));
  return wywolaj("/auth/verify", {
    method: "POST", body: "token=token-strefy",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: STREFA },
  }, db);
}

describe("Pochodzenie login.e-kancelaria.app", () => {
  it("jest na liście dozwolonych pochodzeń razem z serwisem", () => {
    expect(DOZWOLONE_POCHODZENIA).toEqual(expect.arrayContaining(["https://e-kancelaria.app", "https://www.e-kancelaria.app", STREFA]));
  });

  it("preflight z subdomeny dostaje własne Allow-Origin z poświadczeniami", async () => {
    const odp = await wywolaj("/users/me/profil", {
      method: "OPTIONS", headers: { Origin: STREFA, "Access-Control-Request-Method": "PATCH" },
    });
    expect(odp.status).toBe(204);
    expect(odp.headers.get("Access-Control-Allow-Origin")).toBe(STREFA);
    expect(odp.headers.get("Access-Control-Allow-Credentials")).toBe("true");
  });

  it("zmiana stanu z subdomeny przechodzi kontrolę SEC-01, a z obcej subdomeny nie", async () => {
    const db = bazaD1();
    dodajKonto(db, "u1", "klient@example.com");
    const jwt = await signJwt({ sub: "u1", email: "klient@example.com" }, JWT);
    mockFetch();
    const naglowki = (origin: string) => ({ Cookie: `ek_session=${jwt}`, Origin: origin, "Content-Type": "application/json" });
    const obca = await wywolaj("/users/me/profil", { method: "PATCH", body: "{}", headers: naglowki("https://zly.e-kancelaria.app") }, db);
    expect(obca.status).toBe(403);
    const strefa = await wywolaj("/users/me/profil", { method: "PATCH", body: "{}", headers: naglowki(STREFA) }, db);
    expect(strefa.status).not.toBe(403);
    expect(strefa.headers.get("Access-Control-Allow-Origin")).toBe(STREFA);
  });
});

describe("Odsyłacze i powroty strefy klienta", () => {
  it("adres powrotu: trasy strefy na subdomenie, pozostałe w serwisie, domyślnie panel", () => {
    expect(adresPowrotu(null)).toBe(`${STREFA}/panel`);
    expect(adresPowrotu("/panel/plan?plan=konto-kancelaria")).toBe(`${STREFA}/panel/plan?plan=konto-kancelaria`);
    expect(adresPowrotu("/panel?sprawy=aktywne")).toBe(`${STREFA}/panel?sprawy=aktywne`);
    expect(adresPowrotu("/przepisy/szukaj?q=najem")).toBe("https://e-kancelaria.app/przepisy/szukaj?q=najem");
    expect(adresPowrotu("/panelik")).toBe("https://e-kancelaria.app/panelik");
  });

  it("wiadomość z odsyłaczem logowania prowadzi do /potwierdz-email na subdomenie", async () => {
    const db = bazaD1();
    dodajKonto(db, "u2", "jan@example.com");
    const wywolania = mockFetch();
    const odp = await post("/auth/request-link", { email: "jan@example.com", purpose: "login" }, db, { Origin: STREFA });
    expect(odp.status).toBe(200);
    const mail = wywolania.find((w) => w.adres.startsWith("https://api.resend.com/"));
    expect(mail?.cialo).toContain(`${STREFA}/potwierdz-email?token=`);
    expect(mail?.cialo).not.toContain("https://e-kancelaria.app/potwierdz-email");
  });

  it("potwierdzenie bez ścieżki powrotu kończy się w panelu na subdomenie z ciasteczkiem całej domeny", async () => {
    const db = bazaD1();
    dodajKonto(db, "u3", "jan@example.com");
    mockFetch();
    const odp = await zalogujOdsylaczem(db);
    expect(odp.status).toBe(303);
    expect(odp.headers.get("Location")).toBe(`${STREFA}/panel`);
    expect(odp.headers.get("Set-Cookie")).toContain("Domain=.e-kancelaria.app");
  });

  it("powrót do strony serwisu wraca na apex, a błąd odsyłacza na /potwierdz-email subdomeny", async () => {
    const db = bazaD1();
    dodajKonto(db, "u4", "jan@example.com");
    mockFetch();
    const odp = await zalogujOdsylaczem(db, "/przepisy/szukaj?q=najem");
    expect(odp.headers.get("Location")).toBe("https://e-kancelaria.app/przepisy/szukaj?q=najem");
    const ponownie = await wywolaj("/auth/verify?token=token-strefy", {}, db);
    expect(ponownie.headers.get("Location")).toBe(`${STREFA}/potwierdz-email?blad=uzyty`);
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM magic_links WHERE used_at IS NOT NULL").n).toBe(1);
  });
});
