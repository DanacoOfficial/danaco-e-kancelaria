import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { atrapaFetch, bazaD1, dodajSprawe, kontekst, podpisHmac, SEKRET_MOSTU, srodowisko, type BazaTestowa } from "./atrapy";

afterEach(() => vi.unstubAllGlobals());

const MIN = 60_000;

async function zegar(db: BazaTestowa) {
  const ctx = kontekst();
  await worker.scheduled({ cron: "*/15 * * * *", scheduledTime: Date.now(), noRetry() {} } as ScheduledController,
    srodowisko(db), ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
}

const biegi = (db: BazaTestowa, id: string) =>
  db.surowa.prepare("SELECT ok, kod FROM analizy_cli WHERE case_id = ? ORDER BY id").all(id);
const aktualizacja = (db: BazaTestowa, id: string) =>
  (db.surowa.prepare("SELECT updated_at FROM cases WHERE id = ?").get(id) as { updated_at: number }).updated_at;

/** Most odpowiada na pytanie o stan zlecenia; zlecenie analizy przyjmuje kodem 202. */
function atrapaZeStanem(stan: (sprawa: string) => Response) {
  return atrapaFetch(({ adres, cialo }) =>
    adres.endsWith("/silnik/sprawa")
      ? stan((JSON.parse(cialo) as { sprawa_id: string }).sprawa_id)
      : new Response("{}", { status: 202 }));
}

const wToku = (od_s = 3000, zlecen = 1) => new Response(JSON.stringify({ ok: true, w_toku: true, od_s, zlecen }), { status: 200 });
const nieZnana = () => new Response(JSON.stringify({ ok: true, w_toku: false, od_s: null, zlecen: 0 }), { status: 200 });

describe("Strażnik a kolejka silnika (WORKER-DANE-7)", () => {
  it("zlecenie wciąż trzymane przez most nie jest nieudanym biegiem ani nie dostaje ponownego zlecenia", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing", updated_at: Date.now() - 50 * MIN });
    const wywolania = atrapaZeStanem(() => wToku());
    const przed = Date.now();
    await zegar(db);
    expect(biegi(db, id)).toEqual([]);
    expect(wywolania.filter((w) => w.adres === "https://most.test/silnik/zlec")).toHaveLength(0);
    expect(aktualizacja(db, id)).toBeGreaterThanOrEqual(przed);
    expect((db.surowa.prepare("SELECT status FROM cases WHERE id = ?").get(id) as { status: string }).status).toBe("analyzing");
  });

  it("pytanie do mostu jest podpisane sekretem mostu i niesie identyfikator sprawy", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing", updated_at: Date.now() - 50 * MIN });
    const wywolania = atrapaZeStanem(() => wToku());
    await zegar(db);
    const pytanie = wywolania.find((w) => w.adres === "https://most.test/silnik/sprawa")!;
    expect(JSON.parse(pytanie.cialo)).toEqual({ sprawa_id: id });
    expect(pytanie.naglowki.get("X-Worker-Signature"))
      .toBe(podpisHmac(SEKRET_MOSTU, pytanie.naglowki.get("X-Worker-Timestamp")!, pytanie.cialo));
  });

  it("most nie zna zlecenia: brak_oddzwonienia i ponowne zlecenie jak dotąd", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing", updated_at: Date.now() - 50 * MIN });
    const wywolania = atrapaZeStanem(nieZnana);
    await zegar(db);
    expect(biegi(db, id)).toEqual([{ ok: 0, kod: "brak_oddzwonienia" }]);
    expect(wywolania.filter((w) => w.adres === "https://most.test/silnik/zlec")).toHaveLength(1);
  });

  it.each([
    ["stary most (404)", () => new Response("{}", { status: 404 })],
    ["błąd bramy (502)", () => new Response("{}", { status: 502 })],
    ["niejasna odpowiedź", () => new Response(JSON.stringify({ ok: true }), { status: 200 })],
    ["zlecenie trzymane ponad 3 h", () => wToku(3 * 3600 + 1)],
  ])("%s: strażnik postępuje jak dotąd", async (_opis, odpowiedz) => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing", updated_at: Date.now() - 50 * MIN });
    const wywolania = atrapaZeStanem(odpowiedz);
    await zegar(db);
    expect(biegi(db, id)).toEqual([{ ok: 0, kod: "brak_oddzwonienia" }]);
    expect(wywolania.filter((w) => w.adres === "https://most.test/silnik/zlec")).toHaveLength(1);
  });

  it("sześć spraw w kolejce: żadna nie głodzi pozostałych (po dwóch przebiegach pytano o każdą)", async () => {
    const db = bazaD1();
    const ids = Array.from({ length: 6 }, (_, i) => dodajSprawe(db, { status: "analyzing", updated_at: Date.now() - (60 - i) * MIN }));
    const wywolania = atrapaZeStanem(() => wToku());
    await zegar(db);
    await zegar(db);
    const pytane = new Set(wywolania.filter((w) => w.adres === "https://most.test/silnik/sprawa").map((w) => JSON.parse(w.cialo).sprawa_id));
    expect([...pytane].sort()).toEqual([...ids].sort());
    for (const id of ids) expect(biegi(db, id)).toEqual([]);
  });

  it("świeża sprawa (poniżej 35 min) nie wywołuje pytania do mostu", async () => {
    const db = bazaD1();
    dodajSprawe(db, { status: "analyzing", updated_at: Date.now() - 10 * MIN });
    const wywolania = atrapaZeStanem(() => wToku());
    await zegar(db);
    expect(wywolania.filter((w) => w.adres === "https://most.test/silnik/sprawa")).toHaveLength(0);
  });
});

describe("Czas biegu razem z kolejką (analizy_cli.czas_calkowity_ms)", () => {
  async function oddzwon(db: BazaTestowa, sprawa: string, ladunek: unknown) {
    const ctx = kontekst();
    await worker.fetch(new Request(`https://api.e-kancelaria.app/wynik-cli/${sprawa}`, {
      method: "POST",
      headers: { "X-Worker-Secret": "sekret-workera-testowy", "cf-connecting-ip": "192.0.2.41", "Content-Type": "application/json" },
      body: JSON.stringify(ladunek),
    }), srodowisko(db), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
  }

  it("zapisuje czas mostu obok czasu silnika", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    atrapaFetch();
    await oddzwon(db, id, { ok: true, wynik: { findings: [{ tytul: "x" }] }, czas_ms: 167_031, czas_mostu_ms: 323_404 });
    expect(db.surowa.prepare("SELECT czas_ms, czas_calkowity_ms FROM analizy_cli").get())
      .toEqual({ czas_ms: 167_031, czas_calkowity_ms: 323_404 });
  });

  it("nieudany bieg też zapisuje czas mostu", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    atrapaFetch();
    await oddzwon(db, id, { ok: false, kod: "przekroczony_czas", czas_mostu_ms: 1_800_000 });
    expect(db.surowa.prepare("SELECT ok, czas_calkowity_ms FROM analizy_cli").get()).toEqual({ ok: 0, czas_calkowity_ms: 1_800_000 });
  });

  it("Worker wdrożony przed migracją: zapis biegu nie ginie (licznik nieudanych biegów działa)", async () => {
    const db = bazaD1();
    db.surowa.exec("ALTER TABLE analizy_cli DROP COLUMN czas_calkowity_ms");
    const id = dodajSprawe(db, { status: "analyzing" });
    atrapaFetch();
    await oddzwon(db, id, { ok: false, kod: "blad_cli", czas_mostu_ms: 5000 });
    expect(biegi(db, id)).toEqual([{ ok: 0, kod: "blad_cli" }]);
  });
});
