// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { PROBY_POWIADOMIENIA, zakonczNiepowodzeniem } from "../src/routes/analyze";
import { templateAnalizaNieudana } from "../src/lib/email-templates";
import { bazaD1, dodajSprawe, kontekst, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";

afterEach(() => vi.unstubAllGlobals());

interface Mail { to: string; subject: string; html: string }

/** Fetch bez sieci: proxy odpowiada 202, Resend 200 albo 500 według `resendDziala`. */
function mockPoczty(resendDziala: () => boolean = () => true) {
  const maile: Mail[] = [];
  vi.stubGlobal("fetch", vi.fn(async (wejscie: RequestInfo | URL, opcje?: RequestInit) => {
    const zadanie = new Request(wejscie, opcje);
    if (zadanie.url.startsWith("https://proxy.test/")) return new Response("{}", { status: 202 });
    if (zadanie.url.startsWith("https://api.resend.com/")) {
      if (!resendDziala()) return new Response("awaria", { status: 500 });
      const cialo = JSON.parse(await zadanie.text()) as { to: string[]; subject: string; html: string };
      maile.push({ to: cialo.to[0], subject: cialo.subject, html: cialo.html });
      return new Response(JSON.stringify({ id: `re_${maile.length}` }), { status: 200 });
    }
    throw new Error(`Test próbował wyjść do sieci: ${zadanie.url}`);
  }));
  return maile;
}

const doKlienta = (maile: Mail[]) => maile.filter((m) => m.to === "klient@example.com");
const doOperatora = (maile: Mail[]) => maile.filter((m) => m.to !== "klient@example.com");

function wynik(db: BazaTestowa, id: string) {
  const w = db.surowa.prepare("SELECT status, result FROM cases WHERE id = ?").get(id) as { status: string; result: string };
  return { status: w.status, ...(JSON.parse(w.result || "{}") as Record<string, unknown>) };
}

const pocztaKlienta = (db: BazaTestowa) =>
  db.surowa.prepare("SELECT ok FROM poczta_dziennik WHERE rodzaj = 'analiza-nieudana' ORDER BY id").all() as Array<{ ok: number }>;

async function zegar(db: BazaTestowa) {
  const ctx = kontekst();
  await worker.scheduled({ cron: "*/15 * * * *", scheduledTime: Date.now(), noRetry() {} } as ScheduledController,
    srodowisko(db), ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
}

function dwaNieudaneBiegi(db: BazaTestowa, id: string) {
  for (let i = 0; i < 2; i++) {
    db.surowa.prepare("INSERT INTO analizy_cli (case_id, ok, kod, created_at) VALUES (?, 0, 'blad_cli', ?)").run(id, Date.now() - 1000 - i);
  }
}

describe("Wiadomość do klienta o nieudanej analizie", () => {
  it("monitor po trzecim nieudanym biegu: jedna wiadomość do klienta, wpis w dzienniku poczty, alert operatora", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing", plan: "pro", updated_at: Date.now() - 40 * 60_000 });
    dwaNieudaneBiegi(db, id);
    const maile = mockPoczty();
    await zegar(db);

    expect(wynik(db, id)).toMatchObject({ status: "error", powiadomienie: "wyslane", powiadomienie_proby: 1 });
    const klient = doKlienta(maile);
    expect(klient).toHaveLength(1);
    expect(klient[0].subject).toContain(id.slice(0, 8).toUpperCase());
    expect(pocztaKlienta(db)).toEqual([{ ok: 1 }]);
    const operator = doOperatora(maile);
    expect(operator).toHaveLength(1);
    expect(operator[0].html).toContain("Klient dostał wiadomość");

    // Kolejne przebiegi crona nie wysyłają drugiej wiadomości.
    await zegar(db);
    await zegar(db);
    expect(doKlienta(maile)).toHaveLength(1);
    expect(pocztaKlienta(db)).toHaveLength(1);
  });

  it("oddzwonienie z trzecim nieudanym biegiem: jedna wiadomość, spóźnione oddzwonienie nie wysyła drugiej", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    dwaNieudaneBiegi(db, id);
    const maile = mockPoczty();
    const oddzwon = async () => {
      const ctx = kontekst();
      await worker.fetch(new Request(`https://api.e-kancelaria.app/wynik-cli/${id}`, {
        method: "POST",
        headers: { "X-Worker-Secret": SEKRET_WORKERA, "cf-connecting-ip": "192.0.2.70", "Content-Type": "application/json" },
        body: JSON.stringify({ ok: false, kod: "blad_cli" }),
      }), srodowisko(db), ctx as unknown as ExecutionContext);
      await ctx.dokoncz();
    };
    await oddzwon();
    await oddzwon();
    expect(wynik(db, id).status).toBe("error");
    expect(doKlienta(maile)).toHaveLength(1);
  });

  it("równoległe zakończenia tej samej sprawy dają jedną wiadomość", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    const maile = mockPoczty();
    const env = srodowisko(db);
    await Promise.all([zakonczNiepowodzeniem(id, env, "a"), zakonczNiepowodzeniem(id, env, "b")]);
    expect(doKlienta(maile)).toHaveLength(1);
  });

  it("nieudana wysyłka: alert mówi, że klient nie dostał wiadomości, a cron ją ponawia raz", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    let resend = false;
    const maile = mockPoczty(() => resend);
    // Pierwsza próba: Resend nie działa — ani klient, ani operator nic nie dostają.
    await zakonczNiepowodzeniem(id, srodowisko(db), "Engine CLI nie dostarczyl wyniku po trzech biegach");
    expect(wynik(db, id)).toMatchObject({ status: "error", powiadomienie: "oczekuje", powiadomienie_proby: 1 });
    expect(pocztaKlienta(db)).toEqual([{ ok: 0 }]);

    resend = true;
    await zegar(db);
    expect(wynik(db, id)).toMatchObject({ powiadomienie: "wyslane", powiadomienie_proby: 2 });
    expect(doKlienta(maile)).toHaveLength(1);
    await zegar(db);
    expect(doKlienta(maile)).toHaveLength(1);
    expect(pocztaKlienta(db)).toEqual([{ ok: 0 }, { ok: 1 }]);
  });

  it("alert operatora przy nieudanej pierwszej wysyłce zaznacza brak wiadomości do klienta", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    // Resend odrzuca wyłącznie wiadomość do klienta.
    const maile: Mail[] = [];
    vi.stubGlobal("fetch", vi.fn(async (wejscie: RequestInfo | URL, opcje?: RequestInit) => {
      const cialo = JSON.parse(await new Request(wejscie, opcje).text()) as { to: string[]; subject: string; html: string };
      if (cialo.to[0] === "klient@example.com") return new Response("awaria", { status: 500 });
      maile.push({ to: cialo.to[0], subject: cialo.subject, html: cialo.html });
      return new Response(JSON.stringify({ id: "re_1" }), { status: 200 });
    }));
    await zakonczNiepowodzeniem(id, srodowisko(db), "powod");
    expect(maile).toHaveLength(1);
    expect(maile[0].html).toContain("Klient NIE dostał jeszcze wiadomości");
    expect(maile[0].html).toContain("cron ponowi wysyłkę");
  });

  it(`po ${PROBY_POWIADOMIENIA} nieudanych próbach cron przestaje ponawiać i alarmuje operatora`, async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    let resend = false;
    const maile = mockPoczty(() => resend);
    await zakonczNiepowodzeniem(id, srodowisko(db), "powod");
    for (let i = 1; i < PROBY_POWIADOMIENIA; i++) await zegar(db);
    expect(wynik(db, id)).toMatchObject({ powiadomienie: "nieudane", powiadomienie_proby: PROBY_POWIADOMIENIA });
    expect(pocztaKlienta(db)).toHaveLength(PROBY_POWIADOMIENIA);

    // Poczta nie działa także dla operatora: dziennik poczty pokazuje alert przy zakończeniu sprawy
    // i alert o niepowiadomionym kliencie z ostatniej próby.
    const alerty = db.surowa.prepare("SELECT COUNT(*) AS n FROM poczta_dziennik WHERE rodzaj = 'alert-operatora'").get() as { n: number };
    expect(alerty.n).toBe(2);

    resend = true;
    await zegar(db);
    expect(doKlienta(maile)).toHaveLength(0);
    expect(pocztaKlienta(db)).toHaveLength(PROBY_POWIADOMIENIA);
  });

  it("ostatnia nieudana próba: operator dostaje alert, że klient nie został powiadomiony", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "error", result: JSON.stringify({
      error: "x", komunikat: "y", powiadomienie: "oczekuje", powiadomienie_proby: PROBY_POWIADOMIENIA - 1,
    }) });
    const maile: Mail[] = [];
    vi.stubGlobal("fetch", vi.fn(async (wejscie: RequestInfo | URL, opcje?: RequestInit) => {
      const cialo = JSON.parse(await new Request(wejscie, opcje).text()) as { to: string[]; subject: string; html: string };
      if (cialo.to[0] === "klient@example.com") return new Response("awaria", { status: 500 });
      maile.push({ to: cialo.to[0], subject: cialo.subject, html: cialo.html });
      return new Response(JSON.stringify({ id: "re_1" }), { status: 200 });
    }));
    await zegar(db);
    expect(wynik(db, id)).toMatchObject({ powiadomienie: "nieudane" });
    expect(maile.map((m) => m.subject)).toEqual(["[e-kancelaria] Klient nie został powiadomiony o nieudanej analizie"]);
    expect(maile[0].html).toContain(id);
  });

  it("próba przerwana w toku wraca do kolejki dopiero po 30 minutach", async () => {
    const db = bazaD1();
    const sprawa = (od: number) => dodajSprawe(db, { status: "error", result: JSON.stringify({
      error: "x", komunikat: "y", powiadomienie: "w_toku", powiadomienie_od: od, powiadomienie_proby: 1,
    }) });
    const swieza = sprawa(Date.now() - 5 * 60_000);
    const porzucona = sprawa(Date.now() - 31 * 60_000);
    const maile = mockPoczty();
    await zegar(db);
    expect(wynik(db, swieza).powiadomienie).toBe("w_toku");
    expect(wynik(db, porzucona)).toMatchObject({ powiadomienie: "wyslane", powiadomienie_proby: 2 });
    expect(doKlienta(maile)).toHaveLength(1);
  });

  it("sprawa bez adresu e-mail: bez wysyłki do klienta, operator dostaje alert z informacją", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing", email: "" });
    const maile = mockPoczty();
    await zakonczNiepowodzeniem(id, srodowisko(db), "powod");
    expect(wynik(db, id).powiadomienie).toBe("brak_adresu");
    expect(maile).toHaveLength(1);
    expect(maile[0].html).toContain("brak adresu");
    await zegar(db);
    expect(maile).toHaveLength(1);
  });

  it("błędne sprawy sprzed wdrożenia (bez stanu powiadomienia) nie dostają wiadomości z crona", async () => {
    const db = bazaD1();
    dodajSprawe(db, { status: "error", result: JSON.stringify({ error: "stary", komunikat: "y" }) });
    dodajSprawe(db, { status: "error", result: "nie-json" });
    const maile = mockPoczty();
    await zegar(db);
    expect(maile).toHaveLength(0);
  });

  it("ponowiona analiza, która znów się nie udała, daje nową wiadomość", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    const maile = mockPoczty();
    await zakonczNiepowodzeniem(id, srodowisko(db), "pierwsza");
    db.surowa.prepare("UPDATE cases SET status = 'analyzing' WHERE id = ?").run(id);
    await zakonczNiepowodzeniem(id, srodowisko(db), "druga");
    expect(doKlienta(maile)).toHaveLength(2);
  });
});

describe("Treść wiadomości o nieudanej analizie", () => {
  const { subject, html } = templateAnalizaNieudana("klient@example.com", "ABC12345");

  it("temat niesie numer sprawy", () => {
    expect(subject).toBe("Analiza sprawy ABC12345 nie została ukończona — e-kancelaria.app");
  });

  it("podaje dalsze kroki zgodne z zasadami serwisu: ponowna analiza, pełny zwrot, reklamacja, kontakt", () => {
    expect(html).toContain("ponownie uruchomimy analizę bez dodatkowych opłat");
    expect(html).toContain("zwrócimy pełną kwotę");
    expect(html).toContain("30 dni");
    expect(html).toContain("§ 12 Regulaminu");
    expect(html).toContain("mailto:support@e-kancelaria.app");
  });

  it("nie składa obietnic czasu analizy", () => {
    expect(html).not.toMatch(/\d+\s*minut/);
  });
});
