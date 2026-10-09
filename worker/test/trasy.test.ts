import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { atrapaFetch, bazaD1, dodajSprawe, kontekst, SEKRET_WORKERA, srodowisko } from "./atrapy";

let licznikIp = 0;
// Każdy test ma własny adres: limity zapytań żyją w pamięci modułu.
const noweIp = () => `198.51.100.${++licznikIp}`;

async function zapytaj(sciezka: string, opcje: RequestInit & { ip?: string } = {}, env = srodowisko(bazaD1())) {
  const naglowki = new Headers(opcje.headers);
  naglowki.set("cf-connecting-ip", opcje.ip ?? noweIp());
  const ctx = kontekst();
  const odp = await worker.fetch(
    new Request(`https://api.e-kancelaria.app${sciezka}`, { ...opcje, headers: naglowki }),
    env, ctx as unknown as ExecutionContext,
  );
  await ctx.dokoncz();
  return odp;
}

afterEach(() => vi.unstubAllGlobals());

describe("Worker: trasy podstawowe", () => {
  it("OPTIONS zwraca 204 z CORS dla dozwolonego pochodzenia", async () => {
    const odp = await zapytaj("/cases", { method: "OPTIONS", headers: { Origin: "https://www.e-kancelaria.app" } });
    expect(odp.status).toBe(204);
    expect(odp.headers.get("Access-Control-Allow-Origin")).toBe("https://www.e-kancelaria.app");
    expect(odp.headers.get("Access-Control-Allow-Credentials")).toBe("true");
  });

  it("obce pochodzenie nie jest odbijane w CORS", async () => {
    const odp = await zapytaj("/", { headers: { Origin: "https://zly.example" } });
    expect(odp.headers.get("Access-Control-Allow-Origin")).toBe("https://e-kancelaria.app");
  });

  it("GET / odpowiada 200 i nagłówkiem noindex", async () => {
    const odp = await zapytaj("/");
    expect(odp.status).toBe(200);
    expect(await odp.json()).toMatchObject({ ok: true, service: "lexai-worker" });
    expect(odp.headers.get("X-Robots-Tag")).toContain("noindex");
  });

  it("robots.txt pozwala pobierać (wykluczenie robi nagłówek noindex)", async () => {
    const odp = await zapytaj("/robots.txt");
    expect(odp.status).toBe(200);
    expect(await odp.text()).toContain("Allow: /");
  });

  it("/health sprawdza bazę: 200 przy działającej, 503 przy awarii", async () => {
    expect((await zapytaj("/health")).status).toBe(200);
    const zepsuta = srodowisko(bazaD1(), {
      DB: { prepare: () => { throw new Error("D1 niedostępna"); } } as unknown as D1Database,
    });
    const odp = await zapytaj("/health", {}, zepsuta);
    expect(odp.status).toBe(503);
    expect(await odp.json()).toMatchObject({ status: "degraded", db: false });
  });

  it("/health czyta z repliki D1 (sesja first-unconstrained), a awaria sesji daje 503", async () => {
    const baza = bazaD1();
    const withSession = vi.fn(() => baza);
    const zReplika = srodowisko(baza, { DB: { ...baza, withSession } as unknown as D1Database });
    expect((await zapytaj("/health", {}, zReplika)).status).toBe(200);
    expect(withSession).toHaveBeenCalledWith("first-unconstrained");

    const zepsutaSesja = srodowisko(bazaD1(), {
      DB: { withSession: () => ({ prepare: () => { throw new Error("replika niedostępna"); } }) } as unknown as D1Database,
    });
    const odp = await zapytaj("/health", {}, zepsutaSesja);
    expect(odp.status).toBe(503);
    expect(await odp.json()).toMatchObject({ db: false });
  });

  it("nieznana trasa zwraca 404 w JSON", async () => {
    const odp = await zapytaj("/nie-ma-takiej");
    expect(odp.status).toBe(404);
    expect(await odp.json()).toEqual({ error: "Not found" });
  });
});

describe("Worker: trasy chronione sekretem", () => {
  it.each([
    ["POST", "/analyze/abc"],
    ["POST", "/wynik-cli/abc"],
    ["GET", "/internal/sprawy"],
    ["POST", "/internal/ponow"],
    ["GET", "/internal/statystyki"],
  ])("%s %s bez sekretu zwraca 401", async (metoda, sciezka) => {
    expect((await zapytaj(sciezka, { method: metoda })).status).toBe(401);
    const zly = await zapytaj(sciezka, { method: metoda, headers: { "X-Worker-Secret": "zly" } });
    expect(zly.status).toBe(401);
  });

  it("pusty WORKER_SECRET nie otwiera tras chronionych", async () => {
    const env = srodowisko(bazaD1(), { WORKER_SECRET: "" });
    const odp = await zapytaj("/wynik-cli/abc", { method: "POST", headers: { "X-Worker-Secret": "" }, body: "{}" }, env);
    expect(odp.status).toBe(401);
  });

  it("/internal/sprawy z sekretem zwraca sprawy z filtrem statusu", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    dodajSprawe(db, { status: "completed" });
    const odp = await zapytaj("/internal/sprawy?status=analyzing",
      { headers: { "X-Worker-Secret": SEKRET_WORKERA } }, srodowisko(db));
    expect(odp.status).toBe(200);
    const dane = await odp.json() as { ile: number; sprawy: Array<{ id: string; status: string }> };
    expect(dane.ile).toBe(1);
    expect(dane.sprawy[0]).toMatchObject({ id, status: "analyzing" });
  });

  it("/internal/ponow nie rusza zakończonej sprawy", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "completed" });
    const odp = await zapytaj("/internal/ponow", {
      method: "POST", headers: { "X-Worker-Secret": SEKRET_WORKERA }, body: JSON.stringify({ sprawa: id }),
    }, srodowisko(db));
    expect(odp.status).toBe(409);
  });
});

describe("Worker: limity zapytań", () => {
  it("szóste wywołanie /analyze/ w minucie z jednego adresu dostaje 429", async () => {
    const env = srodowisko(bazaD1());
    const ip = noweIp();
    const kody: number[] = [];
    for (let i = 0; i < 6; i++) kody.push((await zapytaj("/analyze/x", { method: "POST", ip }, env)).status);
    expect(kody.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(kody[5]).toBe(429);
  });

  it("licznik trwały w D1 działa także dla nowej instancji (pusta pamięć)", async () => {
    const db = bazaD1();
    const ip = noweIp();
    const okno = Math.floor(Date.now() / 60_000);
    db.surowa.prepare("INSERT INTO limity_zadan (klucz, liczba, okno) VALUES (?, ?, ?)")
      .run(`${ip}|/cases|${okno}`, 10, okno);
    const odp = await zapytaj("/cases", { method: "POST", ip, body: "{}" }, srodowisko(db));
    expect(odp.status).toBe(429);
  });

  it("X-Klient-IP liczy się tylko z sekretem serwera witryny", async () => {
    const env = srodowisko(bazaD1());
    const ip = noweIp();
    const podszyty = "203.0.113.77";
    for (let i = 0; i < 5; i++) {
      await zapytaj("/analyze/x", { method: "POST", ip, headers: { "X-Klient-IP": podszyty } }, env);
    }
    // Bez sekretu nagłówek jest ignorowany: limit dotyczy adresu połączenia.
    const szosty = await zapytaj("/analyze/x", { method: "POST", ip, headers: { "X-Klient-IP": "203.0.113.78" } }, env);
    expect(szosty.status).toBe(429);
    atrapaFetch();
    const zSekretem = await zapytaj("/analyze/x", {
      method: "POST", ip, headers: { "X-Klient-IP": "203.0.113.79", "X-Worker-Secret": SEKRET_WORKERA },
    }, env);
    expect(zSekretem.status).not.toBe(429);
  });
});
