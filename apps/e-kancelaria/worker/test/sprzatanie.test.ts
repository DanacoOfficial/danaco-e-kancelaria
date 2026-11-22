// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { bazaD1, dodajSprawe } from "./mocks";

const SQL = readFileSync(path.join(__dirname, "..", "src", "db", "jednorazowe", "2026-10-07-usun-sprawe-testowa-db160e60.sql"), "utf8");
const ID = "db160e60-0ab2-4147-9396-f4b34f22cc42";
const CZAS = 1791363320766;

const sprawa = (nadpisz: Record<string, string | number | null> = {}) => ({
  id: ID, status: "pending", plan: "pro", email: "support@danaco-core.pl", category: "pismo-sad",
  created_at: CZAS, updated_at: CZAS, ...nadpisz,
});

describe("Jednorazowe usunięcie sprawy testowej db160e60", () => {
  it("usuwa dokładnie tę nieopłaconą sprawę i nic więcej", () => {
    const db = bazaD1();
    dodajSprawe(db, sprawa());
    const inna = dodajSprawe(db, { status: "pending", plan: "pro" });
    db.surowa.exec(SQL);
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM cases WHERE id = ?").get(ID)).toEqual({ n: 0 });
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM cases WHERE id = ?").get(inna)).toEqual({ n: 1 });
  });

  it.each([
    ["opłacona sesją Stripe", { stripe_session_id: "cs_live_x" }],
    ["stan paid", { status: "paid" }],
    ["inny pakiet", { plan: "basic" }],
    ["inny adres", { email: "klient@example.com" }],
    ["inny czas utworzenia", { created_at: CZAS + 1000 }],
    ["zapisana płatność", { platnosc: "oplacona" }],
    ["jest wynik", { result: "{}" }],
  ])("nie usuwa sprawy, gdy jest %s", (_nazwa, zmiana) => {
    const db = bazaD1();
    dodajSprawe(db, sprawa(zmiana));
    db.surowa.exec(SQL);
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM cases WHERE id = ?").get(ID)).toEqual({ n: 1 });
  });

  it("nie usuwa sprawy z biegiem analizy ani ze sprawą potomną", () => {
    const db = bazaD1();
    dodajSprawe(db, sprawa());
    db.surowa.prepare("INSERT INTO analizy_cli (case_id, ok, created_at) VALUES (?, 0, ?)").run(ID, Date.now());
    db.surowa.exec(SQL);
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM cases WHERE id = ?").get(ID)).toEqual({ n: 1 });
    db.surowa.prepare("DELETE FROM analizy_cli").run();
    dodajSprawe(db, { parent_case_id: ID });
    db.surowa.exec(SQL);
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM cases WHERE id = ?").get(ID)).toEqual({ n: 1 });
  });
});
