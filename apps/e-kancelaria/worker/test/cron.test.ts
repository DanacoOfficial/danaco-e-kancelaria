// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as modulGlowny from "../src/index";
import worker from "../src/index";
import { CRON_CO_15_MIN, CRON_RETENCJI, CRON_TYGODNIOWY, rateBuckets } from "../src/lib/harmonogram";
import { mockFetch, bazaD1, kontekst, srodowisko, type BazaTestowa } from "./mocks";

// workerd (wrangler dev) odrzuca nazwane eksporty modułu głównego, które nie są obsługą: „Incorrect type for map entry”.
describe("Moduł główny Workera", () => {
  it("eksportuje wyłącznie obsługę domyślną", () => {
    expect(Object.keys(modulGlowny)).toEqual(["default"]);
  });
});

afterEach(() => vi.unstubAllGlobals());

async function zegar(db: BazaTestowa, cron: string) {
  const ctx = kontekst();
  await worker.scheduled({ cron, scheduledTime: Date.now(), noRetry() {} } as ScheduledController,
    srodowisko(db), ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
}

describe("Wyzwalacze cron (WORKER-DANE-16)", () => {
  it("wrangler.toml zawiera dokładnie trzy wyzwalacze zgodne ze stałymi z index.ts", () => {
    const toml = readFileSync(path.join(__dirname, "..", "wrangler.toml"), "utf8");
    const linia = toml.split("\n").find((l) => /^crons\s*=/.test(l)) ?? "";
    const lancuchy = [...linia.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    expect(lancuchy).toEqual([CRON_TYGODNIOWY, CRON_CO_15_MIN, CRON_RETENCJI]);
  });

  it("tygodniowy wyzwalacz Cloudflare (dzień 1) wypada w niedzielę", () => {
    // W skladni Cloudflare 1 = niedziela; potwierdzone przebiegami 19.04, 05.07 i 04.10.2026.
    for (const dzien of ["2026-04-19", "2026-07-05", "2026-10-04"]) {
      expect(new Date(`${dzien}T03:00:00Z`).getUTCDay()).toBe(0);
    }
    expect(CRON_TYGODNIOWY.split(" ")[4]).toBe("1");
  });
});

describe("Czyszczenie limitów zadań (N-5)", () => {
  const okno = () => Math.floor(Date.now() / 60_000);

  it("zegar co 15 minut usuwa liczniki starsze niż dwie godziny, a nowsze zostawia", async () => {
    const db = bazaD1();
    const wstaw = db.surowa.prepare("INSERT INTO limity_zadan (klucz, liczba, okno) VALUES (?, 1, ?)");
    wstaw.run("stary", okno() - 121);
    wstaw.run("swiezy", okno() - 5);
    mockFetch();
    await zegar(db, CRON_CO_15_MIN);
    const klucze = (db.surowa.prepare("SELECT klucz FROM limity_zadan").all() as Array<{ klucz: string }>).map((w) => w.klucz);
    expect(klucze).toEqual(["swiezy"]);
  });
});

describe("Limity zapytań w pamięci instancji (N-5)", () => {
  async function zapytaj(sciezka: string, ip: string, metoda = "GET") {
    const ctx = kontekst();
    return worker.fetch(new Request(`https://api.e-kancelaria.app${sciezka}`, {
      method: metoda, headers: { "cf-connecting-ip": ip },
    }), srodowisko(bazaD1()), ctx as unknown as ExecutionContext);
  }

  it("trasy z własnymi koszykami nie blokują się wzajemnie", async () => {
    const ip = "198.51.100.150";
    const kody: number[] = [];
    for (let i = 0; i < 21; i++) kody.push((await zapytaj("/auth/verify?token=x", ip)).status);
    // 21. wywołanie /auth/verify przekracza limit 20/min, ale pozostałe trasy tego adresu działają.
    expect(kody[20]).toBe(429);
    expect((await zapytaj("/health", ip)).status).toBe(200);
    expect((await zapytaj("/users/me", ip)).status).toBe(401);
    expect((await zapytaj("/auth/stan", ip)).status).toBe(200);
  });

  it("wpisy po upływie okna są usuwane, gdy mapa urośnie", async () => {
    rateBuckets.clear();
    for (let i = 0; i < 600; i++) rateBuckets.set(`stary-${i}`, { count: 1, resetAt: Date.now() - 1000 });
    await zapytaj("/health", "198.51.100.151");
    expect(rateBuckets.size).toBeLessThan(10);
  });

  it("rejestracja przypomnienia ma twardy limit 10 na minutę z jednego adresu", async () => {
    const ip = "198.51.100.152";
    const kody: number[] = [];
    for (let i = 0; i < 11; i++) kody.push((await zapytaj("/abandonment/register", ip, "POST")).status);
    expect(kody.slice(0, 10).every((k) => k !== 429)).toBe(true);
    expect(kody[10]).toBe(429);
  });
});
