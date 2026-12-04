// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, expect, it } from "vitest";

const wymagaj = createRequire(import.meta.url);
const { DatabaseSync } = wymagaj("node:sqlite") as typeof import("node:sqlite");

const KATALOG = path.join(__dirname, "..", "src", "db");
const SCHEMAT = readFileSync(path.join(KATALOG, "schema.sql"), "utf8");
const MIGAWKA = readFileSync(path.join(__dirname, "schemat-d1-production.sql"), "utf8");
const MIGRACJE = readdirSync(path.join(KATALOG, "migracje")).filter((f) => f.endsWith(".sql")).sort();

type Baza = InstanceType<typeof DatabaseSync>;
type Wiersz = Record<string, unknown>;

/** Struktura bazy bez zależności od kolejności kolumn (ALTER dopisuje je na końcu). */
function struktura(baza: Baza) {
  const tabele: Record<string, Array<[string, string, number, string, number]>> = {};
  const nazwyTabel = baza.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all() as Wiersz[];
  for (const { name } of nazwyTabel) {
    const kolumny = baza.prepare(`PRAGMA table_xinfo("${name}")`).all() as Wiersz[];
    tabele[String(name)] = kolumny
      .map((k): [string, string, number, string, number] => [
        String(k.name), String(k.type).toUpperCase(), Number(k.notnull),
        String(k.dflt_value ?? "").replace(/^["']|["']$/g, ""), Number(k.pk),
      ])
      .sort((a, b) => a[0].localeCompare(b[0]));
  }
  const indeksy: Record<string, unknown> = {};
  const wszystkie = baza.prepare("SELECT name, tbl_name, sql FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL").all() as Wiersz[];
  for (const { name, tbl_name, sql } of wszystkie) {
    const kolumny = (baza.prepare(`PRAGMA index_info("${name}")`).all() as Wiersz[]).map((k) => String(k.name));
    const tekst = String(sql);
    indeksy[String(name)] = {
      tabela: tbl_name,
      unikalny: /^\s*CREATE\s+UNIQUE/i.test(tekst),
      kolumny,
      warunek: (tekst.match(/\bWHERE\b([\s\S]*)$/i)?.[1] ?? "").replace(/\s+/g, " ").trim(),
    };
  }
  return { tabele, indeksy };
}

describe("schema.sql a schemat produkcji i migracje", () => {
  it("migawka produkcji + migracje daje dokładnie schemat z schema.sql", () => {
    const zMigracji = new DatabaseSync(":memory:");
    zMigracji.exec(MIGAWKA);
    for (const plik of MIGRACJE) zMigracji.exec(readFileSync(path.join(KATALOG, "migracje", plik), "utf8"));

    const zSchematu = new DatabaseSync(":memory:");
    zSchematu.exec(SCHEMAT);

    expect(struktura(zSchematu)).toEqual(struktura(zMigracji));
  });

  it("schema.sql jest idempotentny (drugie wykonanie nie zmienia i nie przerywa)", () => {
    const baza = new DatabaseSync(":memory:");
    baza.exec(SCHEMAT);
    const przed = struktura(baza);
    baza.exec(SCHEMAT);
    expect(struktura(baza)).toEqual(przed);
  });

  it("schema.sql nie zawiera ALTER TABLE (zmiany schematu tylko w migracjach)", () => {
    const bezKomentarzy = SCHEMAT.replace(/--.*$/gm, "");
    expect(bezKomentarzy).not.toMatch(/\bALTER\s+TABLE\b/i);
  });

  it("każdy plik migracji ma datę w nazwie i komentarz z poleceniem wykonania", () => {
    expect(MIGRACJE.length).toBeGreaterThan(0);
    for (const plik of MIGRACJE) {
      expect(plik).toMatch(/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.sql$/);
      expect(readFileSync(path.join(KATALOG, "migracje", plik), "utf8")).toMatch(/wrangler d1 execute/);
    }
  });
});
