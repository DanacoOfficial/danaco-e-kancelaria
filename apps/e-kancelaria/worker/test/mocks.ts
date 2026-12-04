// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Mocks środowiska Workera do testów bez sieci: D1 na node:sqlite ze schematem
 * produkcji, kontekst wykonania zbierający waitUntil i podmieniany fetch.
 */
import { createRequire } from "node:module";
import { readdirSync, readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import path from "node:path";
import { vi } from "vitest";
import type { Env } from "../src/index";

const wymagaj = createRequire(import.meta.url);
const { DatabaseSync } = wymagaj("node:sqlite") as typeof import("node:sqlite");

const SCHEMAT = readFileSync(path.join(__dirname, "schemat-d1-production.sql"), "utf8");
// Migracje przygotowane do wdrożenia stosujemy po schemacie produkcji, w kolejności nazw.
const KATALOG_MIGRACJI = path.join(__dirname, "..", "src", "db", "migracje");
const MIGRACJE = readdirSync(KATALOG_MIGRACJI).filter((f) => f.endsWith(".sql")).sort()
  .map((f) => readFileSync(path.join(KATALOG_MIGRACJI, f), "utf8"));

type Wartosc = string | number | bigint | null | Uint8Array;

function wartosciD1(argumenty: unknown[]): Wartosc[] {
  return argumenty.map((a, i) => {
    if (a === undefined) throw new Error(`D1_TYPE_ERROR: undefined w parametrze ${i + 1}`);
    if (typeof a === "boolean") return a ? 1 : 0;
    return a as Wartosc;
  });
}

class Zapytanie {
  constructor(private baza: InstanceType<typeof DatabaseSync>, private sql: string, private param: Wartosc[] = []) {}

  bind(...argumenty: unknown[]) {
    return new Zapytanie(this.baza, this.sql, wartosciD1(argumenty));
  }

  async first<T = Record<string, unknown>>(kolumna?: string): Promise<T | null> {
    const wiersz = this.baza.prepare(this.sql).get(...this.param) as Record<string, unknown> | undefined;
    if (!wiersz) return null;
    return (kolumna ? wiersz[kolumna] : { ...wiersz }) as T;
  }

  async all<T = Record<string, unknown>>() {
    const wyniki = this.baza.prepare(this.sql).all(...this.param).map((w) => ({ ...w })) as T[];
    return { results: wyniki, success: true, meta: {} };
  }

  async run() {
    const w = this.baza.prepare(this.sql).run(...this.param);
    return { success: true, meta: { changes: Number(w.changes), last_row_id: Number(w.lastInsertRowid) } };
  }
}

export function bazaD1() {
  const baza = new DatabaseSync(":memory:");
  baza.exec(SCHEMAT);
  for (const m of MIGRACJE) baza.exec(m);
  return {
    surowa: baza,
    prepare: (sql: string) => new Zapytanie(baza, sql),
    batch: async (zapytania: Zapytanie[]) => Promise.all(zapytania.map((z) => z.run())),
    exec: async (sql: string) => { baza.exec(sql); return { count: 1, duration: 0 }; },
  };
}

export type BazaTestowa = ReturnType<typeof bazaD1>;

export function kontekst() {
  const zadania: Promise<unknown>[] = [];
  return {
    waitUntil: (p: Promise<unknown>) => { zadania.push(p); },
    passThroughOnException: () => {},
    props: {},
    /** Czeka także na zadania dodane przez inne zadania w tle. */
    async dokoncz() {
      for (let i = 0; i < zadania.length; i++) await zadania[i];
    },
  };
}

export const SEKRET_WORKERA = "sekret-workera-testowy";
export const SEKRET_PROXY = "sekret-proxy-testowy";

export function srodowisko(db: BazaTestowa, nadpisz: Partial<Env> = {}): Env {
  return {
    DB: db as unknown as D1Database,
    FILES: {} as R2Bucket,
    VECTORIZE: { query: async () => ({ matches: [] }) } as unknown as VectorizeIndex,
    AI: { run: async () => ({ data: [] }) } as unknown as Ai,
    FRONTEND_URL: "https://e-kancelaria.app",
    WORKER_SECRET: SEKRET_WORKERA,
    ENGINE_TRYB: "wylacznie",
    ENGINE_URL: "https://proxy.test",
    ENGINE_SECRET: SEKRET_PROXY,
    ANTHROPIC_API_KEY: "",
    RESEND_API_KEY: "re_test",
    JWT_SECRET: "0".repeat(64),
    ...nadpisz,
  };
}

export interface Wywolanie { adres: string; metoda: string; naglowki: Headers; cialo: string }

/**
 * Podmienia globalny fetch. Zlecenia do proxy dostają 202, poczta Resend 200, przygotowanie PDF w witrynie 200;
 * wszystko inne kończy test błędem, żeby żaden test nie wyszedł do sieci.
 */
export function mockFetch(odpowiedzProxy: (wywolanie: Wywolanie) => Response = () => new Response("{}", { status: 202 })) {
  const wywolania: Wywolanie[] = [];
  const fn = vi.fn(async (wejscie: RequestInfo | URL, opcje?: RequestInit) => {
    const zadanie = new Request(wejscie, opcje);
    const wywolanie = { adres: zadanie.url, metoda: zadanie.method, naglowki: zadanie.headers, cialo: await zadanie.text() };
    wywolania.push(wywolanie);
    if (zadanie.url.startsWith("https://proxy.test/")) return odpowiedzProxy(wywolanie);
    if (zadanie.url.startsWith("https://e-kancelaria.app/api/dokumenty?")) {
      return new Response(JSON.stringify({ raport: "gotowy", pismo: "gotowy" }), { status: 200 });
    }
    if (zadanie.url === "https://e-kancelaria.app/api/stripe/anuluj-subskrypcje") {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (zadanie.url.startsWith("https://api.resend.com/")) {
      return new Response(JSON.stringify({ id: "re_" + wywolania.length }), { status: 200 });
    }
    throw new Error(`Test próbował wyjść do sieci: ${zadanie.url}`);
  });
  vi.stubGlobal("fetch", fn);
  return wywolania;
}

export function podpisHmac(sekret: string, znacznik: string, cialo: string): string {
  return createHmac("sha256", sekret).update(`${znacznik}.${cialo}`).digest("hex");
}

export function dodajSprawe(db: BazaTestowa, pola: Partial<Record<string, string | number | null>> = {}) {
  const teraz = Date.now();
  const sprawa = {
    id: crypto.randomUUID(), email: "klient@example.com", category: "windykacja", subtype: "nakaz-zaplaty",
    answers: "{}", status: "pending", plan: "basic", addons: "[]", access_token: "token-dostepu",
    created_at: teraz, updated_at: teraz, ...pola,
  };
  const kolumny = Object.keys(sprawa);
  db.surowa.prepare(`INSERT INTO cases (${kolumny.join(",")}) VALUES (${kolumny.map(() => "?").join(",")})`)
    .run(...(Object.values(sprawa) as Wartosc[]));
  return sprawa.id as string;
}
