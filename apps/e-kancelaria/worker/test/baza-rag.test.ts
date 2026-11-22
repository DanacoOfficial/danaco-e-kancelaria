// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { runScheduledUpdate, zapiszDateBazyPrawnej } from "../src/routes/cron-update";
import { analyzeCase } from "../src/routes/analyze";
import { mockFetch, bazaD1, dodajSprawe, kontekst, srodowisko, type BazaTestowa } from "./mocks";

afterEach(() => vi.unstubAllGlobals());

const meta = (db: BazaTestowa) =>
  db.surowa.prepare("SELECT value, updated_at FROM meta WHERE key = 'legal_data_updated_at'").get() as { value: string; updated_at: number } | undefined;

function srodowiskoZeSzpiegami(db: BazaTestowa, nadpisz: Record<string, unknown> = {}) {
  const zapytanieVectorize = vi.fn(async () => ({ matches: [] }));
  const upsertVectorize = vi.fn(async () => ({}));
  const modelAi = vi.fn(async () => ({ data: [[0.1, 0.2]] }));
  const env = srodowisko(db, {
    VECTORIZE: { query: zapytanieVectorize, upsert: upsertVectorize } as unknown as VectorizeIndex,
    AI: { run: modelAi } as unknown as Ai,
    ...nadpisz,
  });
  return { env, zapytanieVectorize, upsertVectorize, modelAi };
}

describe("Baza RAG (WORKER-DANE-10)", () => {
  it("meta.updated_at nie jest odświeżane, gdy data stanu się nie zmieniła", async () => {
    const db = bazaD1();
    const env = srodowisko(db);
    await zapiszDateBazyPrawnej(env, "2026-04-17", 1_000);
    await zapiszDateBazyPrawnej(env, "2026-04-17", 9_000_000);
    expect(meta(db)).toEqual({ value: "2026-04-17", updated_at: 1_000 });
    await zapiszDateBazyPrawnej(env, "2026-10-01", 5_000_000);
    expect(meta(db)).toEqual({ value: "2026-10-01", updated_at: 5_000_000 });
  });

  it("tryb wylacznie: cron tygodniowy nie robi re-seedu (ani embeddingów, ani zapisu do Vectorize)", async () => {
    const db = bazaD1();
    const { env, upsertVectorize, modelAi } = srodowiskoZeSzpiegami(db);
    const wynik = await runScheduledUpdate(env);
    expect(wynik.ok).toBe(true);
    expect(wynik.summary).toContain("pominięty");
    expect(modelAi).not.toHaveBeenCalled();
    expect(upsertVectorize).not.toHaveBeenCalled();
    expect(meta(db)).toBeUndefined();
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM legal_sources").get()).toEqual({ n: 0 });
  });

  it("tryb pierwszy: drugi przebieg niczego nie zmienia i nie przesuwa meta.updated_at", async () => {
    const db = bazaD1();
    const { env, upsertVectorize } = srodowiskoZeSzpiegami(db, { ENGINE_TRYB: "pierwszy" });
    expect((await runScheduledUpdate(env)).ok).toBe(true);
    const pierwszy = meta(db)!;
    const zapisy = upsertVectorize.mock.calls.length;
    expect(zapisy).toBeGreaterThan(0);
    expect((await runScheduledUpdate(env)).summary).toContain("0 nowych, 0 zaktualizowanych");
    expect(upsertVectorize.mock.calls.length).toBe(zapisy);
    expect(meta(db)).toEqual(pierwszy);
  });

  it("cron tygodniowy w trybie wylacznie nadal czyści retencję", async () => {
    const db = bazaD1();
    const stary = Date.now() - 100 * 24 * 60 * 60 * 1000;
    db.surowa.prepare("INSERT INTO poczta_dziennik (rodzaj, adres, ok, created_at) VALUES ('login', 'a@b.pl', 1, ?)").run(stary);
    const { env } = srodowiskoZeSzpiegami(db);
    const ctx = kontekst();
    await worker.scheduled({ cron: "0 3 * * 1", scheduledTime: Date.now(), noRetry() {} } as ScheduledController,
      env, ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM poczta_dziennik").get()).toEqual({ n: 0 });
  });

  it("analiza w trybie wylacznie nie wysyła kontekstu prawnego i nie dotyka Vectorize ani Workers AI", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "paid", plan: "pro" });
    const wywolania = mockFetch();
    const { env, zapytanieVectorize, modelAi } = srodowiskoZeSzpiegami(db);
    await analyzeCase(id, env);
    const zlecenie = wywolania.find((w) => w.adres === "https://proxy.test/engine/zlec");
    expect(zlecenie).toBeDefined();
    const ladunek = JSON.parse(zlecenie!.cialo) as Record<string, unknown>;
    expect(Object.keys(ladunek).filter((k) => /kontekst|rag|zrodl/i.test(k))).toEqual([]);
    expect(zapytanieVectorize).not.toHaveBeenCalled();
    expect(modelAi).not.toHaveBeenCalled();
  });

  it("ścieżka API jest nieosiągalna w trybie wylacznie nawet z kluczem API", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "paid" });
    const wywolania = mockFetch();
    const { env, zapytanieVectorize, modelAi } = srodowiskoZeSzpiegami(db, { ANTHROPIC_API_KEY: "klucz-testowy" });
    await analyzeCase(id, env, true);
    expect((db.surowa.prepare("SELECT status FROM cases WHERE id = ?").get(id) as { status: string }).status).toBe("error");
    expect(wywolania.some((w) => w.adres.includes("anthropic.com"))).toBe(false);
    expect(zapytanieVectorize).not.toHaveBeenCalled();
    expect(modelAi).not.toHaveBeenCalled();
  });
});
