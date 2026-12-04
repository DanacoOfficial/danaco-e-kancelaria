// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { odczytajZgody } from "../src/routes/cases";
import { bazaD1 } from "./mocks";
import { post, ZGODY } from "./sprzedaz";

// Kreator bez blokad (polecenie Danaco Official 27.10.2026): sprawę blokują tylko e-mail, kategoria,
// regulamin, OWU i dwa oświadczenia z art. 38 pkt 13 u.p.k.; RODO, odpowiedzi i opis są opcjonalne.
const BEZ_RODO = { ...ZGODY, rodo: false };

describe("POST /cases — wymagania miękkie", () => {
  it("sprawa bez zgody RODO, bez podtypu i bez odpowiedzi jest przyjmowana", async () => {
    const db = bazaD1();
    const res = await post("/cases", { email: "klient@example.com", category: "inne", plan: "basic", zgody: BEZ_RODO }, db);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { caseId: string };
    const row = db.surowa.prepare("SELECT category, subtype, answers, zgody FROM cases WHERE id = ?").get(body.caseId) as Record<string, string>;
    expect(row).toMatchObject({ category: "inne", subtype: null, answers: "{}" });
    expect(JSON.parse(row.zgody)).toMatchObject({ rodo: false, regulamin: true });
  });

  it("brak regulaminu, OWU albo oświadczeń o rozpoczęciu świadczenia nadal blokuje (400 brak_zgod)", async () => {
    for (const klucz of ["regulamin", "owu", "zadanieSwiadczenia", "utrataOdstapienia"] as const) {
      const db = bazaD1();
      const res = await post("/cases", { email: "klient@example.com", category: "inne", zgody: { ...ZGODY, [klucz]: false } }, db);
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ kod: "brak_zgod" });
    }
  });

  it("nieprawidłowy e-mail nadal blokuje (wynik i potwierdzenie idą na ten adres)", async () => {
    const res = await post("/cases", { email: "klient@", category: "inne", zgody: ZGODY }, bazaD1());
    expect(res.status).toBe(400);
  });

  it("odczytajZgody zapisuje RODO zgodnie z zaznaczeniem", () => {
    expect(odczytajZgody(BEZ_RODO)?.rodo).toBe(false);
    expect(odczytajZgody(ZGODY)?.rodo).toBe(true);
  });
});
