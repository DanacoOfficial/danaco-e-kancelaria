// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import worker from "../src/index";
import { uruchomRetencje } from "../src/lib/retencja";
import { dzienUtc, wpisLicznika } from "../src/lib/licznik-lejka";
import { bazaD1, kontekst, srodowisko } from "./mocks";

let licznikIp = 0;

async function wyslij(env: ReturnType<typeof srodowisko>, cialo: unknown) {
  const ctx = kontekst();
  const odp = await worker.fetch(
    new Request("https://api.e-kancelaria.app/licznik", {
      method: "POST",
      headers: { "cf-connecting-ip": `198.51.100.${++licznikIp}`, "Content-Type": "application/json" },
      body: typeof cialo === "string" ? cialo : JSON.stringify(cialo),
    }),
    env, ctx as unknown as ExecutionContext,
  );
  await ctx.dokoncz();
  return odp;
}

type Wiersz = { dzien: string; zdarzenie: string; kanal: string; kampania: string; krok: string; liczba: number };
const wiersze = (db: ReturnType<typeof bazaD1>) =>
  db.surowa.prepare("SELECT dzien, zdarzenie, kanal, kampania, krok, liczba FROM lejek_dzienny ORDER BY zdarzenie, krok").all() as Wiersz[];

describe("/licznik: anonimowy dzienny licznik lejka (bez zgody na cookies)", () => {
  it("zlicza zdarzenia w dobie wg zdarzenia, kanału, kampanii i kroku — bez identyfikatora sesji i danych osobowych", async () => {
    const db = bazaD1();
    const env = srodowisko(db);
    for (let i = 0; i < 3; i++) {
      expect((await wyslij(env, { zdarzenie: "wejscie", kanal: "ads", kampania: "12345" })).status).toBe(200);
    }
    await wyslij(env, { zdarzenie: "krok", krok: "1", kanal: "ads", kampania: "12345", sid: "s_nie_zapisuj", email: "a@b.pl", gclid: "XYZ" });
    await wyslij(env, { zdarzenie: "wybor_pakietu", krok: "Pro" });
    const w = wiersze(db);
    expect(w).toContainEqual({ dzien: dzienUtc(), zdarzenie: "wejscie", kanal: "ads", kampania: "12345", krok: "-", liczba: 3 });
    expect(w).toContainEqual({ dzien: dzienUtc(), zdarzenie: "krok", kanal: "ads", kampania: "12345", krok: "1", liczba: 1 });
    expect(w).toContainEqual({ dzien: dzienUtc(), zdarzenie: "wybor_pakietu", kanal: "-", kampania: "-", krok: "pro", liczba: 1 });
    expect(JSON.stringify(w)).not.toMatch(/s_nie_zapisuj|a@b\.pl|XYZ/);
    expect((db.surowa.prepare("SELECT COUNT(*) AS n FROM funnel_events").get() as { n: number }).n).toBe(0);
  });

  it("odrzuca zdarzenia spoza listy i nie zapisuje niebezpiecznych wartości", async () => {
    const db = bazaD1();
    const env = srodowisko(db);
    expect((await wyslij(env, { zdarzenie: "case_paid" })).status).toBe(400);
    expect((await wyslij(env, { zdarzenie: "zakup_klienta_x" })).status).toBe(400);
    await wyslij(env, { zdarzenie: "wejscie", kanal: "<script>", kampania: "https://x.pl/?a=b", krok: "a b" });
    expect(wiersze(db)).toEqual([{ dzien: dzienUtc(), zdarzenie: "wejscie", kanal: "-", kampania: "-", krok: "-", liczba: 1 }]);
  });

  it("nieczytelna treść nie psuje klienta", async () => {
    const db = bazaD1();
    const odp = await wyslij(srodowisko(db), "to nie jest JSON");
    expect(odp.status).toBe(200);
    expect(wiersze(db)).toEqual([]);
  });

  it("wpisLicznika: biała lista zdarzeń i kanałów", () => {
    expect(wpisLicznika({ zdarzenie: "przejscie_do_kasy", kanal: "organic", krok: "basic" })).toEqual({
      zdarzenie: "przejscie_do_kasy", kanal: "organic", kampania: "-", krok: "basic",
    });
    expect(wpisLicznika({ zdarzenie: "inne" })).toBeNull();
    expect(wpisLicznika(null)).toBeNull();
  });

  it("retencja: wpisy starsze niż 365 dni znikają, nowsze zostają", async () => {
    const db = bazaD1();
    const env = srodowisko(db);
    const teraz = Date.UTC(2026, 9, 12);
    const wstaw = db.surowa.prepare("INSERT INTO lejek_dzienny (dzien, zdarzenie, liczba) VALUES (?, 'wejscie', 5)");
    wstaw.run("2025-10-01");
    wstaw.run("2026-10-01");
    const raport = await uruchomRetencje(env, { tryb: "wykonaj", teraz });
    expect(raport.kroki.licznik_lejka).toMatchObject({ kandydaci: 1, zmienione: 1 });
    expect(wiersze(db).map((x) => x.dzien)).toEqual(["2026-10-01"]);
  });
});
