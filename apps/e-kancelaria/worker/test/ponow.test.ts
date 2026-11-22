// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { mockFetch, bazaD1, dodajSprawe, kontekst, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";

afterEach(() => vi.unstubAllGlobals());

let licznikIp = 0;

async function ponow(db: BazaTestowa, cialo: Record<string, unknown>) {
  const ctx = kontekst();
  const odp = await worker.fetch(new Request("https://api.e-kancelaria.app/internal/ponow", {
    method: "POST",
    headers: { "X-Worker-Secret": SEKRET_WORKERA, "cf-connecting-ip": `203.0.113.${100 + ++licznikIp}` },
    body: JSON.stringify(cialo),
  }), srodowisko(db), ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
  return { odp, dane: await odp.json() as Record<string, unknown> };
}

const zlecenia = (wywolania: ReturnType<typeof mockFetch>) =>
  wywolania.filter((w) => w.adres === "https://proxy.test/engine/zlec");

describe("POST /internal/ponow: sprawa bez zapisanej płatności (N-6)", () => {
  it("nieopłacona sprawa bez wymus: 409 nieoplacona i brak zlecenia", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending" });
    const wywolania = mockFetch();
    const { odp, dane } = await ponow(db, { sprawa: id });
    expect(odp.status).toBe(409);
    expect(dane.kod).toBe("nieoplacona");
    expect(zlecenia(wywolania)).toHaveLength(0);
    expect((db.surowa.prepare("SELECT status FROM cases WHERE id = ?").get(id) as { status: string }).status).toBe("pending");
  });

  it("nieopłacona sprawa z wymus: true rusza analiza", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending" });
    const wywolania = mockFetch();
    const { odp, dane } = await ponow(db, { sprawa: id, wymus: true });
    expect(odp.status).toBe(200);
    expect(dane.kod).toBe("zlecone");
    expect(zlecenia(wywolania)).toHaveLength(1);
  });

  it("wymus musi być dokładnie true (tekst „true” albo 1 nie wystarcza)", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending" });
    mockFetch();
    for (const wymus of ["true", 1, "tak"]) {
      expect((await ponow(db, { sprawa: id, wymus })).odp.status).toBe(409);
    }
  });

  it("sprawa z opłaconą sesją Stripe rusza bez wymus", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing", stripe_session_id: "cs_live_1", platnosc: "oplacona" });
    const wywolania = mockFetch();
    expect((await ponow(db, { sprawa: id })).odp.status).toBe(200);
    expect(zlecenia(wywolania)).toHaveLength(1);
  });

  it("sprawa z sesją sprzed pola platnosc (migracja wsteczna) liczy się jako opłacona", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "error", stripe_session_id: "cs_test_stara", platnosc: null });
    mockFetch();
    expect((await ponow(db, { sprawa: id })).odp.status).toBe(200);
  });

  it.each(["zwrocona", "oczekuje", "nieudana"])("platnosc %s wymaga wymus", async (platnosc) => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "refunded", stripe_session_id: "cs_live_2", platnosc });
    const wywolania = mockFetch();
    const { odp, dane } = await ponow(db, { sprawa: id });
    expect(odp.status).toBe(409);
    expect(dane.kod).toBe("nieoplacona");
    expect(zlecenia(wywolania)).toHaveLength(0);
  });

  it("zakończona sprawa nadal daje 409 juz_zakonczona (także z wymus)", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "completed" });
    mockFetch();
    expect((await ponow(db, { sprawa: id, wymus: true })).dane.kod).toBe("juz_zakonczona");
  });
});
