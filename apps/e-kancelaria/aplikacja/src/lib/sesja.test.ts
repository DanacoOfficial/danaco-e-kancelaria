// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let adresKlienta: string | null = "203.0.113.9";
let ciasteczkoSesji: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (ciasteczkoSesji ? { value: ciasteczkoSesji } : undefined) }),
  headers: async () => new Headers(adresKlienta ? { "x-real-ip": adresKlienta } : {}),
}));

import { czyZalogowany, naglowkiWorkera, stanZalogowania, zWorkera } from "./sesja";

let wywolania: Array<{ adres: string; opcje: RequestInit }>;

beforeEach(() => {
  adresKlienta = "203.0.113.9";
  ciasteczkoSesji = undefined;
  wywolania = [];
  vi.stubEnv("WORKER_SECRET", "sekret-testowy");
  vi.stubGlobal("fetch", vi.fn(async (adres: string, opcje: RequestInit) => {
    wywolania.push({ adres, opcje });
    return Response.json({ email: "jan@example.com" });
  }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("Odczyty Workera z komponentów serwerowych panelu", () => {
  it("niosą adres odwiedzającego z sekretem: limit zapytań Workera liczy się per klient, nie per serwer witryny", async () => {
    expect(await naglowkiWorkera("ek_session=jwt")).toEqual({
      Cookie: "ek_session=jwt", "X-Klient-IP": "203.0.113.9", "X-Worker-Secret": "sekret-testowy",
    });
    expect(await zWorkera<{ email: string }>("/konto/stan", "ek_session=jwt")).toEqual({ email: "jan@example.com" });
    expect(wywolania[0].opcje.headers).toMatchObject({ Cookie: "ek_session=jwt", "X-Klient-IP": "203.0.113.9" });
  });

  it("bez adresu klienta nie wysyłają sekretu (samo ciasteczko, jak dotąd)", async () => {
    adresKlienta = null;
    expect(await naglowkiWorkera("ek_session=jwt")).toEqual({ Cookie: "ek_session=jwt" });
  });

  it("odmowa albo awaria Workera daje null", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 429 })));
    expect(await zWorkera("/konto/stan", "ek_session=jwt")).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNRESET"); }));
    expect(await zWorkera("/konto/stan", "ek_session=jwt")).toBeNull();
  });
});

describe("stanZalogowania — trzy stany zamiast fałszywego „niezalogowany”", () => {
  beforeEach(() => { ciasteczkoSesji = "jwt"; });
  const odpowiedz = (status: number, cialo: unknown = {}) =>
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(cialo, { status })));

  it("brak ciasteczka i 401/403 to „nie”", async () => {
    ciasteczkoSesji = undefined;
    expect(await stanZalogowania()).toBe("nie");
    ciasteczkoSesji = "jwt";
    odpowiedz(401);
    expect(await stanZalogowania()).toBe("nie");
    odpowiedz(403);
    expect(await stanZalogowania()).toBe("nie");
  });

  it("429, 5xx i wyjątek sieci to „nieznany”", async () => {
    odpowiedz(500);
    expect(await stanZalogowania()).toBe("nieznany");
    odpowiedz(429);
    expect(await stanZalogowania()).toBe("nieznany");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNRESET"); }));
    expect(await stanZalogowania()).toBe("nieznany");
  });

  it("200 z zalogowany: true to „tak”, czyZalogowany zachowuje zgodność", async () => {
    odpowiedz(200, { zalogowany: true });
    expect(await stanZalogowania()).toBe("tak");
    expect(await czyZalogowany()).toBe(true);
    odpowiedz(200, { zalogowany: false });
    expect(await stanZalogowania()).toBe("nie");
    odpowiedz(500);
    expect(await czyZalogowany()).toBe(false);
  });
});
