// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import worker from "../src/index";
import { bazaD1, dodajSprawe, kontekst, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";

const TOKEN = "a".repeat(64);

async function weryfikuj(
  db: BazaTestowa,
  body: Record<string, string>,
  sekret: string | null = SEKRET_WORKERA,
) {
  const naglowki = new Headers({ "Content-Type": "application/json" });
  if (sekret) naglowki.set("X-Worker-Secret", sekret);
  const ctx = kontekst();
  const odp = await worker.fetch(new Request("https://api.e-kancelaria.app/internal/checkout/verify-case", {
    method: "POST", headers: naglowki, body: JSON.stringify(body),
  }), srodowisko(db), ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
  return odp;
}

describe("POST /internal/checkout/verify-case", () => {
  it("zwraca tylko stan sprawy po sprawdzeniu sekretu, tokenu i emaila", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, {
      access_token: TOKEN, email: "klient@example.com", status: "pending",
      parent_case_id: "00000000-0000-4000-8000-000000000001", plan: "lex-boost", platnosc: "oczekuje",
    });

    const odp = await weryfikuj(db, { caseId: id, accessToken: TOKEN, email: "KLIENT@example.com" });

    expect(odp.status).toBe(200);
    expect(await odp.json()).toEqual({
      ok: true, status: "pending", dokupienie: "lex-boost", platnosc: "oczekuje", rodzic: "00000000-0000-4000-8000-000000000001",
    });
  });

  it("odrzuca brak sekretu oraz niepasujący token lub email", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { access_token: TOKEN, email: "klient@example.com" });
    const body = { caseId: id, accessToken: TOKEN, email: "klient@example.com" };

    expect((await weryfikuj(db, body, null)).status).toBe(401);
    expect((await weryfikuj(db, { ...body, accessToken: "b".repeat(64) })).status).toBe(404);
    expect((await weryfikuj(db, { ...body, email: "inna@example.com" })).status).toBe(404);
  });
});
