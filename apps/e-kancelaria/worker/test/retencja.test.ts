// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { OKRESY_DNI, pseudonimSprawy, uruchomRetencje } from "../src/lib/retencja";
import { mockFetch, bazaD1, dodajSprawe, kontekst, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";

const DZIEN = 24 * 60 * 60 * 1000;
const teraz = Date.now();
const przed = (dni: number) => teraz - dni * DZIEN;

function mockR2(klucze: string[], niepowodzenie: (k: string) => boolean = () => false) {
  const obiekty = new Set(klucze);
  const r2 = {
    delete: async (k: string | string[]) => {
      for (const x of Array.isArray(k) ? k : [k]) {
        if (niepowodzenie(x)) throw new Error("R2 niedostępny");
        obiekty.delete(x);
      }
    },
    list: async (opcje?: { prefix?: string }) => ({
      objects: [...obiekty].filter((k) => k.startsWith(opcje?.prefix ?? "")).map((key) => ({ key })),
      truncated: false,
    }),
  };
  return { obiekty, r2: r2 as unknown as R2Bucket };
}

const plik = (id: string, n = 1) => `${id}/${"a".repeat(8)}-aaaa-aaaa-aaaa-${String(n).padStart(12, "0")}-umowa.pdf`;

function sprawa(db: BazaTestowa, dni: number, pola: Record<string, string | number | null> = {}) {
  return dodajSprawe(db, {
    status: "completed", answers: '{"opis":"dane osobowe klienta"}', result: '{"streszczenie":"wynik"}',
    created_at: przed(dni + 1), updated_at: przed(dni), ...pola,
  });
}

function wiersz(db: BazaTestowa, id: string) {
  return db.surowa.prepare("SELECT * FROM cases WHERE id = ?").get(id) as Record<string, string | number | null>;
}

const licznik = (db: BazaTestowa, tabela: string) =>
  (db.surowa.prepare(`SELECT COUNT(*) AS n FROM ${tabela}`).get() as { n: number }).n;

afterEach(() => vi.unstubAllGlobals());

describe("Retencja: treść spraw (D1 i R2)", () => {
  it("sprawa zakończona sprzed 31 dni traci treść, pliki i adres; dokumentacja rozliczeniowa zostaje", async () => {
    const db = bazaD1();
    const id = sprawa(db, 31);
    const klucze = [plik(id, 1), plik(id, 2)];
    db.surowa.prepare("UPDATE cases SET file_keys = ?, stripe_session_id = 'cs_test_1', platnosc = 'oplacona', plan = 'pro', zgody = '{\"ip_skrot\":\"abc\"}' WHERE id = ?")
      .run(JSON.stringify(klucze), id);
    const r2 = mockR2([...klucze, `${id}/osierocony.bin`, `inna-sprawa/${"b".repeat(8)}.pdf`]);

    const raport = await uruchomRetencje(srodowisko(db, { FILES: r2.r2 }), { tryb: "wykonaj", teraz });

    const w = wiersz(db, id);
    expect(w).toMatchObject({
      email: pseudonimSprawy(id), answers: "{}", result: null, file_keys: "[]", access_token: null,
      stripe_session_id: "cs_test_1", platnosc: "oplacona", plan: "pro", status: "completed",
    });
    expect(w.zgody).toBe('{"ip_skrot":"abc"}');
    expect(w.updated_at).toBe(przed(31));
    expect([...r2.obiekty]).toEqual([`inna-sprawa/${"b".repeat(8)}.pdf`]);
    expect(raport.kroki.tresc_spraw).toMatchObject({ kandydaci: 1, zmienione: 1, pliki: 3 });
  });

  it("dane do pisma (z PESEL) znikają razem z treścią sprawy", async () => {
    const db = bazaD1();
    const id = sprawa(db, 31);
    db.surowa.prepare("UPDATE cases SET dane_pisma = ?, dane_pisma_at = ? WHERE id = ?")
      .run('{"klient":{"imie_nazwisko":"Jan Kowalski","pesel":"44051401359"}}', przed(31), id);

    await uruchomRetencje(srodowisko(db, { FILES: mockR2([]).r2 }), { tryb: "wykonaj", teraz });

    expect(wiersz(db, id)).toMatchObject({ dane_pisma: null, dane_pisma_at: null, email: pseudonimSprawy(id) });
  });

  it("sprawa z 29 dni zostaje nietknięta", async () => {
    const db = bazaD1();
    const id = sprawa(db, 29);
    const r2 = mockR2([plik(id)]);
    db.surowa.prepare("UPDATE cases SET file_keys = ? WHERE id = ?").run(JSON.stringify([plik(id)]), id);
    const raport = await uruchomRetencje(srodowisko(db, { FILES: r2.r2 }), { tryb: "wykonaj", teraz });
    expect(wiersz(db, id)).toMatchObject({ email: "klient@example.com", result: '{"streszczenie":"wynik"}', access_token: "token-dostepu" });
    expect(r2.obiekty.size).toBe(1);
    expect(raport.kroki.tresc_spraw.kandydaci).toBe(0);
  });

  it.each([
    ["error", 31, true],
    ["pending", 31, true],
    // Polityka § 9 ust. 2 lit. h: 30 dni od zarejestrowania pełnego zwrotu (zwrot ustawia updated_at).
    ["refunded", 29, false],
    ["refunded", 31, true],
    ["paid", 31, false],
    ["analyzing", 31, false],
    ["analyzing", 91, true],
    ["paid", 91, true],
  ])("status %s po %i dniach: czyszczenie = %s", async (status, dni, czysci) => {
    const db = bazaD1();
    const id = sprawa(db, dni, { status });
    await uruchomRetencje(srodowisko(db, { FILES: mockR2([]).r2 }), { tryb: "wykonaj", teraz });
    expect(wiersz(db, id).answers === "{}").toBe(czysci);
  });

  it("jest idempotentna: drugi przebieg nie ma kandydatów i nie rusza wiersza", async () => {
    const db = bazaD1();
    const id = sprawa(db, 40);
    const srodowiskoTestu = srodowisko(db, { FILES: mockR2([]).r2 });
    await uruchomRetencje(srodowiskoTestu, { tryb: "wykonaj", teraz });
    const po = wiersz(db, id);
    const drugi = await uruchomRetencje(srodowiskoTestu, { tryb: "wykonaj", teraz });
    expect(drugi.kroki.tresc_spraw).toMatchObject({ kandydaci: 0, zmienione: 0 });
    expect(wiersz(db, id)).toEqual(po);
  });

  it("pliki innej sprawy zapisane w file_keys nie są usuwane", async () => {
    const db = bazaD1();
    const id = sprawa(db, 40);
    const obcy = plik("99999999-9999-9999-9999-999999999999");
    db.surowa.prepare("UPDATE cases SET file_keys = ? WHERE id = ?").run(JSON.stringify([plik(id), obcy]), id);
    const r2 = mockR2([plik(id), obcy]);
    await uruchomRetencje(srodowisko(db, { FILES: r2.r2 }), { tryb: "wykonaj", teraz });
    expect([...r2.obiekty]).toEqual([obcy]);
  });

  it("błąd R2 zostawia wiersz do ponowienia, a pozostałe sprawy są przetwarzane", async () => {
    const db = bazaD1();
    const zla = sprawa(db, 40, { created_at: przed(41) });
    const dobra = sprawa(db, 39);
    db.surowa.prepare("UPDATE cases SET file_keys = ? WHERE id = ?").run(JSON.stringify([plik(zla)]), zla);
    const r2 = mockR2([plik(zla)], (k) => k.startsWith(zla));
    const raport = await uruchomRetencje(srodowisko(db, { FILES: r2.r2 }), { tryb: "wykonaj", teraz });
    expect(wiersz(db, zla).answers).not.toBe("{}");
    expect(wiersz(db, dobra).answers).toBe("{}");
    expect(raport.kroki.tresc_spraw).toMatchObject({ kandydaci: 2, zmienione: 1 });
    expect(raport.kroki.tresc_spraw.blad).toContain("R2 niedostępny");
  });

  it("limit na przebieg: raportuje wszystkich kandydatów, przetwarza tylko część", async () => {
    const db = bazaD1();
    for (let i = 0; i < 3; i++) sprawa(db, 40 + i);
    const raport = await uruchomRetencje(srodowisko(db, { FILES: mockR2([]).r2 }), { tryb: "wykonaj", teraz, maksSpraw: 2 });
    expect(raport.kroki.tresc_spraw).toMatchObject({ kandydaci: 3, zmienione: 2 });
    const reszta = await uruchomRetencje(srodowisko(db, { FILES: mockR2([]).r2 }), { tryb: "wykonaj", teraz, maksSpraw: 2 });
    expect(reszta.kroki.tresc_spraw).toMatchObject({ kandydaci: 1, zmienione: 1 });
  });
});

describe("Retencja: tryb próbny", () => {
  it("niczego nie zmienia w D1 ani w R2 i pokazuje, co zostałoby usunięte (bez adresów e-mail)", async () => {
    const db = bazaD1();
    const id = sprawa(db, 45);
    db.surowa.prepare("UPDATE cases SET file_keys = ? WHERE id = ?").run(JSON.stringify([plik(id)]), id);
    db.surowa.prepare("INSERT INTO funnel_events (event, created_at) VALUES ('plan_selected', ?)").run(przed(400));
    db.surowa.prepare("INSERT INTO poczta_dziennik (rodzaj, adres, ok, created_at) VALUES ('x', 'a@b.pl', 1, ?)").run(przed(100));
    const migawka = JSON.stringify(db.surowa.prepare("SELECT * FROM cases").all());
    const r2 = mockR2([plik(id)]);

    const raport = await uruchomRetencje(srodowisko(db, { FILES: r2.r2 }), { tryb: "proba", teraz });

    expect(JSON.stringify(db.surowa.prepare("SELECT * FROM cases").all())).toBe(migawka);
    expect(r2.obiekty.size).toBe(1);
    expect(licznik(db, "funnel_events")).toBe(1);
    expect(licznik(db, "poczta_dziennik")).toBe(1);
    expect(raport.tryb).toBe("proba");
    expect(raport.kroki.tresc_spraw).toMatchObject({ kandydaci: 1, zmienione: 0, pliki: 1 });
    expect(raport.kroki.zdarzenia_statystyczne).toMatchObject({ kandydaci: 1, zmienione: 0 });
    expect(raport.kroki.dziennik_poczty).toMatchObject({ kandydaci: 1, zmienione: 0 });
    expect(raport.przyklady).toEqual([{ id: id.slice(0, 8), status: "completed", wiek_dni: 45, plikow: 1 }]);
    expect(JSON.stringify(raport)).not.toContain("example.com");
    expect(db.surowa.prepare("SELECT COUNT(*) AS n FROM meta WHERE key = 'retencja_ostatni_bieg'").get()).toEqual({ n: 0 });
  });

  it("tryb wykonaj zapisuje raport ostatniego biegu w meta", async () => {
    const db = bazaD1();
    await uruchomRetencje(srodowisko(db, { FILES: mockR2([]).r2 }), { tryb: "wykonaj", teraz });
    const w = db.surowa.prepare("SELECT value FROM meta WHERE key = 'retencja_ostatni_bieg'").get() as { value: string };
    expect(JSON.parse(w.value).kroki.tresc_spraw).toMatchObject({ kandydaci: 0 });
  });
});

describe("Retencja: pozostałe tabele", () => {
  it("wyniki biegów engine: treść po 30 dniach, metadane po 365 dniach", async () => {
    const db = bazaD1();
    const ins = db.surowa.prepare("INSERT INTO analizy_cli (case_id, ok, wynik, created_at) VALUES (?, 1, ?, ?)");
    ins.run("a", '{"x":1}', przed(31)); ins.run("b", '{"x":2}', przed(10)); ins.run("c", '{"x":3}', przed(400));
    await uruchomRetencje(srodowisko(db), { tryb: "wykonaj", teraz });
    const wiersze = db.surowa.prepare("SELECT case_id, wynik FROM analizy_cli ORDER BY case_id").all();
    expect(wiersze).toEqual([{ case_id: "a", wynik: null }, { case_id: "b", wynik: '{"x":2}' }]);
  });

  it("zdarzenia statystyczne po 365 dniach, wpisy nadużyć po 30, zdarzenia płatności po 90", async () => {
    const db = bazaD1();
    const fe = db.surowa.prepare("INSERT INTO funnel_events (event, created_at) VALUES ('strona_czas', ?)");
    fe.run(przed(366)); fe.run(przed(364));
    const de = db.surowa.prepare("INSERT INTO demo_uzycia (email, ip, fingerprint, created_at) VALUES ('a@b.pl', '1.1.1.1', 'f', ?)");
    de.run(przed(31)); de.run(przed(29));
    const sz = db.surowa.prepare("INSERT INTO stripe_zdarzenia (id, typ, created_at) VALUES (?, 'x', ?)");
    sz.run("evt_1", przed(91)); sz.run("evt_2", przed(89));
    await uruchomRetencje(srodowisko(db), { tryb: "wykonaj", teraz });
    expect(licznik(db, "funnel_events")).toBe(1);
    expect(licznik(db, "demo_uzycia")).toBe(1);
    expect(db.surowa.prepare("SELECT id FROM stripe_zdarzenia").all()).toEqual([{ id: "evt_2" }]);
  });

  it("odsyłacze logowania 30 dni, dziennik poczty 90 dni, porzucone koszyki 30 dni", async () => {
    const db = bazaD1();
    const ml = db.surowa.prepare("INSERT INTO magic_links (token_hash, email, purpose, expires_at, created_at) VALUES (?, 'a@b.pl', 'login', 1, ?)");
    ml.run("h1", przed(31)); ml.run("h2", przed(29));
    const pd = db.surowa.prepare("INSERT INTO poczta_dziennik (rodzaj, adres, ok, created_at) VALUES ('x', 'a@b.pl', 1, ?)");
    pd.run(przed(91)); pd.run(przed(89));
    const ab = db.surowa.prepare("INSERT INTO abandonment (email, first_seen_at, last_seen_at) VALUES (?, ?, ?)");
    ab.run("stary@example.com", przed(31), przed(31)); ab.run("nowy@example.com", przed(29), przed(29));
    await uruchomRetencje(srodowisko(db), { tryb: "wykonaj", teraz });
    expect(db.surowa.prepare("SELECT token_hash FROM magic_links").all()).toEqual([{ token_hash: "h2" }]);
    expect(licznik(db, "poczta_dziennik")).toBe(1);
    expect(db.surowa.prepare("SELECT email FROM abandonment").all()).toEqual([{ email: "nowy@example.com" }]);
  });

  it("konsultacja: dane umówienia usuwane 30 dni po zakończeniu, świeże zostają", async () => {
    const db = bazaD1();
    const ins = db.surowa.prepare(
      `INSERT INTO konsultacje (case_id, email, status, terminy_klienta, kontakt, uwagi, dostep_do, created_at, updated_at)
       VALUES (?, 'klient@example.com', 'zakonczona', 'pon 10:00', '600 600 600', 'uwagi', ?, ?, ?)`,
    );
    ins.run("11111111-aaaa", przed(40), przed(50), przed(35));
    ins.run("22222222-bbbb", przed(5), przed(10), przed(6));
    await uruchomRetencje(srodowisko(db), { tryb: "wykonaj", teraz });
    const w = db.surowa.prepare("SELECT case_id, email, terminy_klienta, kontakt, uwagi, status FROM konsultacje ORDER BY case_id").all();
    expect(w).toEqual([
      { case_id: "11111111-aaaa", email: "usuniete-11111111@e-kancelaria.invalid", terminy_klienta: null, kontakt: null, uwagi: null, status: "zakonczona" },
      { case_id: "22222222-bbbb", email: "klient@example.com", terminy_klienta: "pon 10:00", kontakt: "600 600 600", uwagi: "uwagi", status: "zakonczona" },
    ]);
  });

  it("konta niepotwierdzone po 30 dniach: usuwane tylko bez spraw; potwierdzone zostają", async () => {
    const db = bazaD1();
    const ins = db.surowa.prepare("INSERT INTO users (id, email, email_verified_at, terms_accepted_at, created_at) VALUES (?, ?, ?, 1, ?)");
    ins.run("u-pusty", "pusty@example.com", null, przed(31));
    ins.run("u-sprawa", "sprawa@example.com", null, przed(31));
    ins.run("u-swiezy", "swiezy@example.com", null, przed(5));
    ins.run("u-potw", "potw@example.com", przed(30), przed(60));
    dodajSprawe(db, { user_id: "u-sprawa", created_at: przed(1), updated_at: przed(1) });
    await uruchomRetencje(srodowisko(db), { tryb: "wykonaj", teraz });
    expect(db.surowa.prepare("SELECT id FROM users ORDER BY id").all()).toEqual([{ id: "u-potw" }, { id: "u-sprawa" }, { id: "u-swiezy" }]);
  });

  it("konto niepotwierdzone z abonamentem albo zamówieniem produktu zostaje (dostęp idzie przez user_id)", async () => {
    const db = bazaD1();
    const ins = db.surowa.prepare("INSERT INTO users (id, email, email_verified_at, terms_accepted_at, created_at) VALUES (?, ?, NULL, 1, ?)");
    ins.run("u-abon", "abon@example.com", przed(40));
    ins.run("u-zam", "zam@example.com", przed(40));
    ins.run("u-pusty", "pusty@example.com", przed(40));
    db.surowa.prepare(
      `INSERT INTO abonamenty (id, zamowienie_id, user_id, email, produkt_id, status, limit_miesieczny, plan_analizy, okres_od,
                               oplacony_do, created_at, updated_at) VALUES ('a1', 'z1', 'u-abon', 'abon@example.com', 'b2b-starter', 'aktywny', 50, 'pro', ?, ?, ?, ?)`,
    ).run(przed(40), przed(-20), przed(40), przed(40));
    db.surowa.prepare(
      `INSERT INTO zamowienia_produktow (id, produkt_id, rodzaj, email, user_id, kwota_gr, cena_bazowa_gr, waluta, status, access_token, created_at, updated_at)
       VALUES ('z2', 'lexarena-solo', 'jednorazowy', 'zam@example.com', 'u-zam', 79900, 79900, 'pln', 'oplacone', 't', ?, ?)`,
    ).run(przed(40), przed(40));
    await uruchomRetencje(srodowisko(db), { tryb: "wykonaj", teraz });
    expect(db.surowa.prepare("SELECT id FROM users ORDER BY id").all()).toEqual([{ id: "u-abon" }, { id: "u-zam" }]);
  });

  it("usuwa wygasłą rezerwację emaila po zakończonym abonamencie", async () => {
    const db = bazaD1();
    const staryZam = przed(6 * 365 + 10);
    db.surowa.prepare(
      `INSERT INTO zamowienia_produktow
       (id, produkt_id, rodzaj, email, kwota_gr, cena_bazowa_gr, waluta, status, access_token, created_at, updated_at, retencja_at)
       VALUES ('z-stary-abon', 'b2b-starter', 'abonament', 'usuniete-z-stary@e-kancelaria.invalid',
               4900, 4900, 'pln', 'oplacone', 'token', ?, ?, ?)`
    ).run(staryZam, staryZam, przed(1));
    db.surowa.prepare(
      `INSERT INTO abonamenty (id, zamowienie_id, email, produkt_id, status, plan_analizy, okres_od, created_at, updated_at)
       VALUES ('a-stary', 'z-stary-abon', 'usuniete-a-stary@e-kancelaria.invalid', 'b2b-starter', 'zakonczony', 'basic', ?, ?, ?)`
    ).run(staryZam, staryZam, staryZam);
    db.surowa.prepare(
      "INSERT INTO abonament_rezerwacje (email, zamowienie_id, wygasa_at, updated_at) VALUES ('jan@example.com', 'z-stary-abon', NULL, ?)"
    ).run(staryZam);

    const raport = await uruchomRetencje(srodowisko(db), { tryb: "wykonaj", teraz });

    expect(licznik(db, "abonament_rezerwacje")).toBe(0);
    expect(raport.kroki.produkty_po_okresie.zmienione).toBe(1);
  });

  it("dokumentacja rozliczeniowa starsza niż 6 lat jest usuwana razem z powiązanymi biegami i konsultacją", async () => {
    const db = bazaD1();
    const stara = sprawa(db, 6 * 365 + 10, { created_at: przed(6 * 365 + 11) });
    const mlodsza = sprawa(db, 5 * 365);
    db.surowa.prepare("INSERT INTO analizy_cli (case_id, ok, created_at) VALUES (?, 1, ?)").run(stara, przed(10));
    db.surowa.prepare("INSERT INTO konsultacje (case_id, email, created_at, updated_at) VALUES (?, 'x@example.com', 1, 1)").run(stara);
    await uruchomRetencje(srodowisko(db, { FILES: mockR2([]).r2 }), { tryb: "wykonaj", teraz });
    expect(db.surowa.prepare("SELECT id FROM cases").all()).toEqual([{ id: mlodsza }]);
    expect(licznik(db, "analizy_cli")).toBe(0);
    expect(licznik(db, "konsultacje")).toBe(0);
  });

  it("sesje LexArena znikają po końcu dostępu, a nie po 6 latach od zamówienia (Regulamin § 8b ust. 8)", async () => {
    const db = bazaD1();
    const zam = db.surowa.prepare(`INSERT INTO zamowienia_produktow (id, produkt_id, rodzaj, email, kwota_gr, cena_bazowa_gr, waluta, status, access_token, created_at, updated_at)
      VALUES (?, 'lexarena-solo', 'jednorazowy', 'o@example.com', 79900, 79900, 'pln', 'oplacone', ?, ?, ?)`);
    const dostep = db.surowa.prepare("INSERT INTO lexarena_dostepy (id, zamowienie_id, email, pakiet, sesji_limit, rund_limit, dostep_do, created_at) VALUES (?, ?, 'o@example.com', 'lexarena-solo', 1, 20, ?, ?)");
    const sesja = db.surowa.prepare("INSERT INTO lexarena_sesje (id, dostep_id, kategoria, brief, created_at, updated_at) VALUES (?, ?, 'windykacja', 'b', 1, 1)");
    zam.run("z-stary", "t1", przed(200), przed(200));
    zam.run("z-niedawny", "t2", przed(100), przed(100));
    zam.run("z-aktywny", "t3", przed(10), przed(10));
    dostep.run("d-stary", "z-stary", przed(31), przed(200));
    dostep.run("d-niedawny", "z-niedawny", przed(29), przed(100));
    dostep.run("d-aktywny", "z-aktywny", przed(-60), przed(10));
    sesja.run("s-stary", "d-stary");
    sesja.run("s-niedawny", "d-niedawny");
    sesja.run("s-aktywny", "d-aktywny");
    const proba = await uruchomRetencje(srodowisko(db), { tryb: "proba", teraz });
    expect(proba.kroki.sesje_lexarena_po_dostepie).toMatchObject({ kandydaci: 2, zmienione: 0 });
    const raport = await uruchomRetencje(srodowisko(db), { tryb: "wykonaj", teraz });
    expect(raport.kroki.sesje_lexarena_po_dostepie).toMatchObject({ kandydaci: 2, zmienione: 2 });
    expect(db.surowa.prepare("SELECT id FROM lexarena_sesje ORDER BY id").all()).toEqual([{ id: "s-aktywny" }]);
  });

  it("błąd jednego kroku nie zatrzymuje pozostałych", async () => {
    const db = bazaD1();
    db.surowa.exec("DROP TABLE demo_uzycia");
    db.surowa.prepare("INSERT INTO funnel_events (event, created_at) VALUES ('x', ?)").run(przed(500));
    const raport = await uruchomRetencje(srodowisko(db), { tryb: "wykonaj", teraz });
    expect(raport.kroki.wpisy_naduzyc.blad).toBeTruthy();
    expect(raport.kroki.zdarzenia_statystyczne.zmienione).toBe(1);
  });

  it("okresy w kodzie zgadzają się z Polityką prywatności (§ 9 ust. 2)", () => {
    expect(OKRESY_DNI).toMatchObject({
      trescSprawy: 30, odsylaczeLogowania: 30, dziennikPoczty: 90, porzuconyKoszyk: 30,
      zdarzeniaStatystyczne: 365, konsultacja: 30, kontoNiepotwierdzone: 30, wpisyNaduzyc: 30,
      przestrzenPoPlanie: 30, sesjeLexArenaPoDostepie: 0,
    });
    expect(OKRESY_DNI.dokumentacjaRozliczeniowa).toBeLessThanOrEqual(6 * 365);
  });
});

describe("Retencja: zegar i trasa wewnętrzna", () => {
  async function zegar(db: BazaTestowa, cron: string, nadpisz = {}) {
    const ctx = kontekst();
    await worker.scheduled({ cron, scheduledTime: Date.now(), noRetry() {} } as ScheduledController,
      srodowisko(db, { FILES: mockR2([]).r2, ...nadpisz }), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
  }

  it("zegar dobowy 30 2 * * * usuwa po okresach i nie uruchamia monitor", async () => {
    const db = bazaD1();
    const id = sprawa(db, 40);
    const zawieszona = dodajSprawe(db, { status: "analyzing", updated_at: Date.now() - 60 * 60_000 });
    const wywolania = mockFetch();
    await zegar(db, "30 2 * * *");
    expect(wiersz(db, id).answers).toBe("{}");
    expect(wiersz(db, zawieszona).status).toBe("analyzing");
    expect(wywolania).toHaveLength(0);
  });

  it("RETENCJA_TRYB=proba: zegar tylko liczy", async () => {
    const db = bazaD1();
    const id = sprawa(db, 40);
    await zegar(db, "30 2 * * *", { RETENCJA_TRYB: "proba" });
    expect(wiersz(db, id).answers).not.toBe("{}");
  });

  it("zegar monitor (*/15) nie uruchamia retencji", async () => {
    const db = bazaD1();
    const id = sprawa(db, 40);
    mockFetch();
    await zegar(db, "*/15 * * * *");
    expect(wiersz(db, id).answers).not.toBe("{}");
  });

  async function zapytaj(db: BazaTestowa, metoda: string, sciezka: string, sekret?: string) {
    const ctx = kontekst();
    const naglowki = new Headers({ "cf-connecting-ip": "203.0.113.77" });
    if (sekret) naglowki.set("X-Worker-Secret", sekret);
    const odp = await worker.fetch(new Request(`https://api.e-kancelaria.app${sciezka}`, { method: metoda, headers: naglowki }),
      srodowisko(db, { FILES: mockR2([]).r2 }), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
    return odp;
  }

  it("/internal/retencja bez sekretu zwraca 401", async () => {
    expect((await zapytaj(bazaD1(), "GET", "/internal/retencja")).status).toBe(401);
    expect((await zapytaj(bazaD1(), "POST", "/internal/retencja?tryb=wykonaj", "zly")).status).toBe(401);
  });

  it("GET pokazuje próbę, a usunięcie wymaga POST z ?tryb=wykonaj", async () => {
    const db = bazaD1();
    const id = sprawa(db, 40);
    const proba = await zapytaj(db, "GET", "/internal/retencja?tryb=wykonaj", SEKRET_WORKERA);
    expect((await proba.json() as { tryb: string }).tryb).toBe("proba");
    expect(wiersz(db, id).answers).not.toBe("{}");
    const postProba = await zapytaj(db, "POST", "/internal/retencja", SEKRET_WORKERA);
    expect((await postProba.json() as { tryb: string }).tryb).toBe("proba");
    const wykonanie = await zapytaj(db, "POST", "/internal/retencja?tryb=wykonaj", SEKRET_WORKERA);
    expect((await wykonanie.json() as { tryb: string }).tryb).toBe("wykonaj");
    expect(wiersz(db, id).answers).toBe("{}");
  });
});

describe("Po retencji: odpowiedzi API dla sprawy bez treści", () => {
  async function zapytaj(db: BazaTestowa, sciezka: string, init: RequestInit = {}) {
    const ctx = kontekst();
    const naglowki = new Headers(init.headers);
    naglowki.set("cf-connecting-ip", "203.0.113.88");
    const odp = await worker.fetch(new Request(`https://api.e-kancelaria.app${sciezka}`, { ...init, headers: naglowki }),
      srodowisko(db, { FILES: mockR2([]).r2 }), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
    return odp;
  }

  it("GET /cases/:id: zakończona sprawa bez wyniku zwraca komunikat o usunięciu, nie wieczne czekanie", async () => {
    const db = bazaD1();
    const id = sprawa(db, 40);
    await uruchomRetencje(srodowisko(db, { FILES: mockR2([]).r2 }), { tryb: "wykonaj", teraz });
    const odp = await zapytaj(db, `/cases/${id}`);
    const dane = await odp.json() as { status: string; error: string };
    expect(dane.status).toBe("error");
    expect(dane.error).toContain("usunięty");
  });

  it("GET /dokupienie/:id dla sprawy z usuniętą treścią zwraca 410", async () => {
    const db = bazaD1();
    const id = sprawa(db, 40);
    db.surowa.prepare("UPDATE cases SET result = NULL WHERE id = ?").run(id);
    const odp = await zapytaj(db, `/dokupienie/${id}?token=token-dostepu`);
    expect(odp.status).toBe(410);
    expect(await odp.json()).toMatchObject({ kod: "wygasla" });
  });
});
