// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let ciasteczko: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (n: string) => (n === "ek_session" && ciasteczko ? { value: ciasteczko } : undefined) }),
  headers: async () => new Headers({ "x-real-ip": "203.0.113.7" }),
}));

import { zuzyjZapytanieAi } from "./limit-lex-ai";

interface Wywolanie { adres: string; opcje: RequestInit }
let wywolania: Wywolanie[];
let odpowiedz: () => Response;

beforeEach(() => {
  ciasteczko = "jwt-konta";
  wywolania = [];
  odpowiedz = () => Response.json({ ok: true, id: "11111111-2222-4333-8444-555555555555", zrodlo: "limit" });
  vi.stubEnv("WORKER_SECRET", "sekret-testowy");
  vi.stubEnv("WORKER_URL", "https://worker.test");
  vi.stubGlobal("fetch", vi.fn(async (adres: string, opcje: RequestInit) => {
    wywolania.push({ adres, opcje });
    if (adres.endsWith("/internal/lex-ai/zwrot")) return Response.json({ ok: true });
    return odpowiedz();
  }));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("zuzyjZapytanieAi: rozliczenie zapytania wyszukiwarki AI w Workerze", () => {
  it("bez sesji: 401 wymagane_konto i żadnego wywołania Workera", async () => {
    ciasteczko = undefined;
    expect(await zuzyjZapytanieAi("asystent")).toMatchObject({ ok: false, status: 401, kod: "wymagane_konto" });
    expect(wywolania).toHaveLength(0);
  });

  it("wysyła sesję, sekret i adres odwiedzającego; zwrot idzie z tymi samymi nagłówkami", async () => {
    const w = await zuzyjZapytanieAi("rozmowa");
    expect(w.ok).toBe(true);
    const [zuzycie] = wywolania;
    expect(zuzycie.adres).toBe("https://worker.test/internal/lex-ai/zuzyj");
    expect(zuzycie.opcje.headers).toMatchObject({ Cookie: "ek_session=jwt-konta", "X-Worker-Secret": "sekret-testowy", "X-Klient-IP": "203.0.113.7" });
    expect(JSON.parse(String(zuzycie.opcje.body))).toEqual({ trasa: "rozmowa" });
    if (!w.ok) throw new Error("oczekiwano zużycia");
    await w.zwroc();
    expect(wywolania[1].adres).toBe("https://worker.test/internal/lex-ai/zwrot");
    expect(JSON.parse(String(wywolania[1].opcje.body))).toEqual({ id: "11111111-2222-4333-8444-555555555555" });
    expect(wywolania[1].opcje.headers).toMatchObject({ Cookie: "ek_session=jwt-konta" });
  });

  it("402 z Workera: komunikat i kod dla użytkownika, bez zgadywania liczby kredytów", async () => {
    odpowiedz = () => Response.json({ ok: false, kod: "limit_wyczerpany", error: "Limit wykorzystany." }, { status: 402 });
    expect(await zuzyjZapytanieAi("asystent")).toEqual({ ok: false, status: 402, kod: "limit_wyczerpany", komunikat: "Limit wykorzystany." });
  });

  it("Worker niedostępny albo błąd serwera: odmowa 503 (zapytanie AI nie jest wykonywane bez rozliczenia)", async () => {
    odpowiedz = () => { throw new Error("ECONNREFUSED"); };
    expect(await zuzyjZapytanieAi("asystent")).toMatchObject({ ok: false, status: 503 });
    odpowiedz = () => Response.json({ error: "x" }, { status: 500 });
    expect(await zuzyjZapytanieAi("asystent")).toMatchObject({ ok: false, status: 503 });
  });
});
