// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { propsPomiaruCzasu } from "../src/routes/track";
import { bazaD1, kontekst, SEKRET_WORKERA, srodowisko } from "./mocks";

let licznikIp = 0;

async function wyslij(env: ReturnType<typeof srodowisko>, cialo: unknown) {
  const ctx = kontekst();
  const odp = await worker.fetch(
    new Request("https://api.e-kancelaria.app/track", {
      method: "POST",
      headers: { "cf-connecting-ip": `203.0.113.${++licznikIp}`, "Content-Type": "text/plain;charset=UTF-8" },
      body: typeof cialo === "string" ? cialo : JSON.stringify(cialo),
    }),
    env, ctx as unknown as ExecutionContext,
  );
  await ctx.dokoncz();
  return odp;
}

afterEach(() => vi.unstubAllGlobals());

describe("/track: pomiar czasu na stronie (strona_czas)", () => {
  it("zapisuje pomiar z białej listy pól bez identyfikatora sesji", async () => {
    const db = bazaD1();
    const odp = await wyslij(srodowisko(db), {
      event: "strona_czas", sid: "s_powinien_zniknac",
      props: { p: "/cennik", t: 42, s: 85, o: "<480", r: "www.google.com", u: { utm_source: "newsletter", utm_x: "obce" }, email: "a@b.pl" },
    });
    expect(odp.status).toBe(200);
    const wiersze = db.surowa.prepare("SELECT event, session_id, props FROM funnel_events").all() as Array<{ event: string; session_id: string | null; props: string }>;
    expect(wiersze).toHaveLength(1);
    expect(wiersze[0].event).toBe("strona_czas");
    expect(wiersze[0].session_id).toBeNull();
    expect(JSON.parse(wiersze[0].props)).toEqual({ p: "/cennik", t: 42, s: 85, o: "<480", r: "www.google.com", u: { utm_source: "newsletter" } });
  });

  it("przyjmuje treść text/plain z sendBeacon", async () => {
    const db = bazaD1();
    const odp = await wyslij(srodowisko(db), JSON.stringify({ event: "strona_czas", props: { p: "/porady/alimenty", t: 3, s: 10 } }));
    expect(odp.status).toBe(200);
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM funnel_events").get()).toEqual({ n: 1 });
  });

  it.each([
    ["ścieżka z parametrami", { p: "/cennik?x=1", t: 5, s: 5 }],
    ["ścieżka ze spacją", { p: "/cen nik", t: 5, s: 5 }],
    ["adres bezwzględny", { p: "https://obce.example/", t: 5, s: 5 }],
    ["brak czasu", { p: "/cennik", s: 5 }],
    ["czas zerowy", { p: "/cennik", t: 0, s: 5 }],
    ["czas tekstowy", { p: "/cennik", t: "5", s: 5 }],
    ["brak przewinięcia", { p: "/cennik", t: 5 }],
    ["brak props", undefined],
  ])("odrzuca nieprawidłowe dane: %s", async (_nazwa, props) => {
    const db = bazaD1();
    const odp = await wyslij(srodowisko(db), { event: "strona_czas", props });
    expect(odp.status).toBe(400);
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM funnel_events").get()).toEqual({ n: 0 });
  });

  it("ogranicza czas i przewinięcie do zakresu", () => {
    expect(propsPomiaruCzasu({ p: "/", t: 999999, s: 250 })).toEqual({ p: "/", t: 14400, s: 100 });
  });

  it("pomija szerokość okna i domenę spoza dozwolonych wartości", () => {
    expect(propsPomiaruCzasu({ p: "/", t: 5, s: 5, o: "390x844", r: "zła domena/ścieżka" })).toEqual({ p: "/", t: 5, s: 5 });
  });

  it("pozostałe zdarzenia zachowują dotychczasowe działanie (sid i props bez zmian)", async () => {
    const db = bazaD1();
    await wyslij(srodowisko(db), { event: "plan_selected", sid: "s_1", props: { planId: "pro" } });
    const w = db.surowa.prepare("SELECT session_id, props FROM funnel_events").get() as { session_id: string; props: string };
    expect(w.session_id).toBe("s_1");
    expect(JSON.parse(w.props)).toEqual({ planId: "pro" });
  });
});

describe("/internal/statystyki: czas na stronie", () => {
  it("zwraca średni czas i zasięg przewinięcia dla najczęściej mierzonych podstron", async () => {
    const db = bazaD1();
    const wstaw = db.surowa.prepare("INSERT INTO funnel_events (event, props, created_at) VALUES ('strona_czas', ?, ?)");
    const t = Date.now() - 1000;
    wstaw.run(JSON.stringify({ p: "/cennik", t: 10, s: 40 }), t);
    wstaw.run(JSON.stringify({ p: "/cennik", t: 30, s: 80 }), t);
    wstaw.run(JSON.stringify({ p: "/", t: 6, s: 100 }), t);
    wstaw.run(JSON.stringify({ p: "/stare", t: 99, s: 99 }), Date.now() - 40 * 24 * 60 * 60 * 1000);
    const ctx = kontekst();
    const odp = await worker.fetch(
      new Request("https://api.e-kancelaria.app/internal/statystyki", { headers: { "X-Worker-Secret": SEKRET_WORKERA, "cf-connecting-ip": "203.0.113.200" } }),
      srodowisko(db), ctx as unknown as ExecutionContext,
    );
    expect(odp.status).toBe(200);
    const dane = await odp.json() as { czasNaStronie: Array<Record<string, unknown>> };
    expect(dane.czasNaStronie).toEqual([
      { strona: "/cennik", pomiarow: 2, sredniCzasS: 20, sredniZasiegPrzewiniecia: 60 },
      { strona: "/", pomiarow: 1, sredniCzasS: 6, sredniZasiegPrzewiniecia: 100 },
    ]);
  });
});
