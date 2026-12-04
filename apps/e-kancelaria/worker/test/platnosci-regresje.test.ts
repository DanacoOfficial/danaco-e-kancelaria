// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Regresje płatności z przeglądu 08.10.2026: przejęcie zdarzenia Stripe (idempotencja przy równoległych
 * dostawach), alerty kolejnych zwrotów i zamknięć sporów (N4), rezerwacja abonamentu po porzuconej
 * kasie (N2) i po zdarzeniach SEPA w złej kolejności (N5).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { przypomnijObsluge } from "../src/routes/produkty";
import { GRANICA_SESJI_Z_KWOTA_NETTO_S } from "../src/lib/oferta";
import { mockFetch, bazaD1, dodajSprawe, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";
import { rodzajePoczty, sesja, ustawCene, webhook, wiersz, wiersze, wywolaj, zamow, zdarzenie } from "./sprzedaz";

afterEach(() => vi.unstubAllGlobals());

const alerty = (db: BazaTestowa) => rodzajePoczty(db).filter((r) => r === "alert-operatora").length;
const rezerwacje = (db: BazaTestowa) =>
  wiersze(db, "SELECT email, zamowienie_id, wygasa_at FROM abonament_rezerwacje") as Array<{
    email: string; zamowienie_id: string; wygasa_at: number | null;
  }>;

async function otworzKase(db: BazaTestowa, zamowienieId: string, token: string) {
  return wywolaj(`/internal/produkty/zamowienie/${zamowienieId}?token=${token}`,
    { headers: { "X-Worker-Secret": SEKRET_WORKERA } }, db);
}

describe("Kasa kreatora: cena netto z cennika + VAT 23% (decyzja z 10.10.2026)", () => {
  const sesjaKreatora = (caseId: string, kwota: number, id: string, utworzono?: number) => zdarzenie("checkout.session.completed", {
    id, payment_status: "paid", payment_intent: `pi_${id}`, amount_total: kwota, currency: "pln",
    ...(utworzono !== undefined ? { created: utworzono } : {}),
    customer_email: "klient@example.com", metadata: { caseId, planId: "basic" },
  });
  const potwierdzenie = (wywolania: Array<{ adres: string; cialo: string }>) => wywolania
    .filter((w) => w.adres.startsWith("https://api.resend.com/"))
    .map((w) => JSON.parse(w.cialo) as { subject: string; html: string })
    .find((m) => m.subject.startsWith("Potwierdzenie zamówienia"));

  it("brutto 183,27 zł za pakiet 149 zł uruchamia analizę; e-mail podaje netto, VAT i brutto; lejek zapisuje netto", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", plan: "basic" });
    const wywolania = mockFetch();
    await webhook(sesjaKreatora(id, 18_327, "cs_brutto"), db);
    expect(wiersz(db, "SELECT platnosc FROM cases WHERE id = ?", id)).toEqual({ platnosc: "oplacona" });
    const mail = potwierdzenie(wywolania)!;
    expect(mail.html).toContain("Cena netto");
    expect(mail.html).toContain("149,00 zł");
    expect(mail.html).toContain("34,27 zł");
    expect(mail.html).toContain("183,27 zł");
    const lejek = wiersz<{ props: string }>(db, "SELECT props FROM funnel_events WHERE event = 'case_paid'");
    expect(JSON.parse(lejek.props)).toMatchObject({ kwotaZl: 149 });
    // Anonimowy dzienny licznik zakupów (bez zgody na cookies, bez identyfikatorów).
    expect(wiersz(db, "SELECT zdarzenie, kanal, krok, liczba FROM lejek_dzienny WHERE zdarzenie = 'zakup'"))
      .toEqual({ zdarzenie: "zakup", kanal: "-", krok: "basic", liczba: 1 });
  });

  it("dawna kwota netto (sesja kasy sprzed zmiany) jest przyjmowana bez rozbicia VAT; inna kwota nie uruchamia analizy", async () => {
    const db = bazaD1();
    const stara = dodajSprawe(db, { status: "pending", plan: "basic" });
    const zla = dodajSprawe(db, { status: "pending", plan: "basic" });
    const wywolania = mockFetch();
    await webhook(sesjaKreatora(stara, 14_900, "cs_netto", GRANICA_SESJI_Z_KWOTA_NETTO_S), db);
    expect(wiersz(db, "SELECT platnosc FROM cases WHERE id = ?", stara)).toEqual({ platnosc: "oplacona" });
    expect(potwierdzenie(wywolania)!.html).not.toContain("Cena netto");
    await webhook(sesjaKreatora(zla, 18_300, "cs_zla", GRANICA_SESJI_Z_KWOTA_NETTO_S), db);
    expect(wiersz(db, "SELECT platnosc, status FROM cases WHERE id = ?", zla)).toMatchObject({ status: "pending" });
    expect(alerty(db)).toBe(1);
  });

  it("kwota netto sesji utworzonej po granicy wydania albo bez pola created nie uruchamia analizy; alert operatora", async () => {
    const db = bazaD1();
    const pozna = dodajSprawe(db, { status: "pending", plan: "basic" });
    const bezDaty = dodajSprawe(db, { status: "pending", plan: "basic" });
    mockFetch();
    await webhook(sesjaKreatora(pozna, 14_900, "cs_pozna", GRANICA_SESJI_Z_KWOTA_NETTO_S + 1), db);
    await webhook(sesjaKreatora(bezDaty, 14_900, "cs_bez_daty"), db);
    expect(wiersz(db, "SELECT status FROM cases WHERE id = ?", pozna)).toMatchObject({ status: "pending" });
    expect(wiersz(db, "SELECT status FROM cases WHERE id = ?", bezDaty)).toMatchObject({ status: "pending" });
    expect(alerty(db)).toBe(2);
  });
});

describe("Webhook: przejęcie zdarzenia Stripe", () => {
  it("ta sama dostawa dwa razy: skutki i alert raz, wpis zdarzenia z typem i sprawą", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "paid", platnosc: "oplacona" });
    mockFetch();
    const zd = zdarzenie("charge.refunded", { id: "ch_1", amount: 14_900, amount_refunded: 5_000, refunded: false, metadata: { caseId: id } });
    await webhook(zd, db);
    const powtorka = await webhook(zd, db);
    expect(await powtorka.json()).toMatchObject({ ok: true, powtorka: true });
    expect(alerty(db)).toBe(1);
    expect(wiersz(db, "SELECT typ, sprawa_id FROM stripe_zdarzenia WHERE id = ?", zd.id)).toEqual({ typ: "charge.refunded", sprawa_id: id });
  });

  it("dostawa w trakcie obsługi innej instancji dostaje 409 i niczego nie wykonuje; przejęcie po przerwanej obsłudze wygasa", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "paid", platnosc: "oplacona" });
    mockFetch();
    const zd = zdarzenie("charge.refunded", { id: "ch_2", amount: 14_900, amount_refunded: 14_900, refunded: true, metadata: { caseId: id } });
    db.surowa.prepare("INSERT INTO stripe_zdarzenia (id, typ, sprawa_id, created_at) VALUES (?, 'w_toku:charge.refunded', NULL, ?)")
      .run(zd.id, Date.now());
    const wToku = await webhook(zd, db);
    expect(wToku.status).toBe(409);
    expect(alerty(db)).toBe(0);
    expect(wiersz<{ status: string }>(db, "SELECT status FROM cases WHERE id = ?", id).status).toBe("paid");

    db.surowa.prepare("UPDATE stripe_zdarzenia SET created_at = ? WHERE id = ?").run(Date.now() - 3 * 60 * 1000, zd.id);
    const poPrzerwaniu = await webhook(zd, db);
    expect(poPrzerwaniu.status).toBe(200);
    expect(wiersz<{ status: string }>(db, "SELECT status FROM cases WHERE id = ?", id).status).toBe("refunded");
    expect(alerty(db)).toBe(1);
    expect(wiersz(db, "SELECT typ FROM stripe_zdarzenia WHERE id = ?", zd.id)).toEqual({ typ: "charge.refunded" });
  });

  it("odpowiedź błędna (brak caseId) zwalnia przejęcie, więc ponowiona dostawa jest obsługiwana od nowa", async () => {
    const db = bazaD1();
    mockFetch();
    const zd = zdarzenie("checkout.session.completed", { id: "cs_x", payment_status: "paid", metadata: {} });
    expect((await webhook(zd, db)).status).toBe(400);
    expect(wiersze(db, "SELECT id FROM stripe_zdarzenia")).toEqual([]);
  });

  it("zdarzenie spoza obsługi nie zostawia wpisu", async () => {
    const db = bazaD1();
    const odp = await webhook(zdarzenie("payment_intent.created", { id: "pi_1" }), db);
    expect(await odp.json()).toMatchObject({ obsluzone: false });
    expect(wiersze(db, "SELECT id FROM stripe_zdarzenia")).toEqual([]);
  });
});

describe("N4: kolejne zdarzenia z tym samym stanem płatności nadal alarmują obsługę", () => {
  it("sprawa: drugi zwrot częściowy (inne zdarzenie, większa kwota) daje drugi wpis i drugi alert", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "paid", platnosc: "oplacona" });
    mockFetch();
    await webhook(zdarzenie("charge.refunded", { id: "ch_3", amount: 14_900, amount_refunded: 3_000, refunded: false, metadata: { caseId: id } }), db);
    await webhook(zdarzenie("charge.refunded", { id: "ch_3", amount: 14_900, amount_refunded: 6_000, refunded: false, metadata: { caseId: id } }), db);
    expect(alerty(db)).toBe(2);
    const wpisy = wiersze(db, "SELECT szczegoly FROM dziennik_zdarzen WHERE zdarzenie = 'platnosc.zwrot' ORDER BY id") as Array<{ szczegoly: string }>;
    expect(wpisy.map((w) => JSON.parse(w.szczegoly).zwrocono_gr)).toEqual([3_000, 6_000]);
    expect(wiersz(db, "SELECT platnosc, status FROM cases WHERE id = ?", id)).toEqual({ platnosc: "zwrocona_czesciowo", status: "paid" });
  });

  it("sprawa: zamknięcie sporu ze statusem innym niż won/lost (warning_closed) alarmuje mimo stanu „spor”", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "paid", platnosc: "oplacona" });
    mockFetch();
    await webhook(zdarzenie("charge.dispute.created", { id: "dp_1", status: "warning_needs_response", amount: 14_900, metadata: { caseId: id } }), db);
    await webhook(zdarzenie("charge.dispute.closed", { id: "dp_1", status: "warning_closed", amount: 14_900, metadata: { caseId: id } }), db);
    expect(alerty(db)).toBe(2);
    expect(wiersz<{ platnosc: string }>(db, "SELECT platnosc FROM cases WHERE id = ?", id).platnosc).toBe("spor");
  });

  it("produkt: drugi zwrot częściowy abonamentu i zamknięcie sporu bez rozstrzygnięcia dają osobne alerty", async () => {
    const db = bazaD1();
    ustawCene(db, "pakiet-rodzinny", 4_900, "eur");
    const { tresc } = await zamow(db, "pakiet-rodzinny", "kancelaria@example.com", { firma: "Kancelaria Test" });
    mockFetch();
    await webhook(sesja(tresc.zamowienieId as string, "pakiet-rodzinny", { payment_intent: "pi_p" }), db);
    db.surowa.prepare("DELETE FROM poczta_dziennik").run();
    await webhook(zdarzenie("charge.refunded", { id: "ch_p", payment_intent: "pi_p", amount: 4_900, amount_refunded: 1_000, refunded: false }), db);
    await webhook(zdarzenie("charge.refunded", { id: "ch_p", payment_intent: "pi_p", amount: 4_900, amount_refunded: 2_000, refunded: false }), db);
    await webhook(zdarzenie("charge.dispute.created", { id: "dp_p", payment_intent: "pi_p", status: "needs_response", amount: 4_900 }), db);
    await webhook(zdarzenie("charge.dispute.closed", { id: "dp_p", payment_intent: "pi_p", status: "warning_closed", amount: 4_900 }), db);
    expect(alerty(db)).toBe(4);
  });
});

describe("Rezerwacja abonamentu (jeden zakup na adres)", () => {
  async function dwaZamowienia() {
    const db = bazaD1();
    ustawCene(db, "pakiet-rodzinny", 4_900, "eur");
    const a = await zamow(db, "pakiet-rodzinny", "kancelaria@example.com", { firma: "Kancelaria Test" });
    return { db, a: a.tresc as { zamowienieId: string; token: string } };
  }

  it("drugie zamówienie tego samego adresu przy otwartej kasie: 409 ma_abonament z informacją, kiedy ponowić", async () => {
    const { db } = await dwaZamowienia();
    const b = await zamow(db, "pakiet-rodzinny", "KANCELARIA@example.com", { firma: "Kancelaria Test" });
    expect(b.odp.status).toBe(409);
    expect(b.tresc).toMatchObject({ kod: "ma_abonament" });
    expect(String(b.tresc.error)).toContain("45 minut");
  });

  it("otwarcie kasy zwraca termin wygaśnięcia sesji Stripe (31 min) i odnawia rezerwację na 45 min", async () => {
    const { db, a } = await dwaZamowienia();
    const przed = Date.now();
    const odp = await otworzKase(db, a.zamowienieId, a.token);
    expect(odp.status).toBe(200);
    const dane = await odp.json() as { sesjaWygasaAt: number };
    expect(dane.sesjaWygasaAt * 1000).toBeGreaterThanOrEqual(przed + 31 * 60 * 1000 - 1000);
    expect(dane.sesjaWygasaAt * 1000).toBeLessThanOrEqual(Date.now() + 31 * 60 * 1000);
    const [r] = rezerwacje(db);
    expect(r.wygasa_at! - przed).toBeGreaterThanOrEqual(45 * 60 * 1000 - 1000);
    expect(r.wygasa_at! - przed).toBeLessThanOrEqual(45 * 60 * 1000 + 1000);
  });

  it("N2: checkout.session.expired porzuconej kasy zwalnia rezerwację i pozwala złożyć nowe zamówienie", async () => {
    const { db, a } = await dwaZamowienia();
    expect((await otworzKase(db, a.zamowienieId, a.token)).status).toBe(200);
    db.surowa.prepare("UPDATE abonament_rezerwacje SET updated_at = updated_at - 2000").run();
    const utworzona = Math.floor(Date.now() / 1000);
    const odp = await webhook(zdarzenie("checkout.session.expired", {
      id: "cs_porzucona", created: utworzona, status: "expired", payment_status: "unpaid",
      metadata: { zamowienieId: a.zamowienieId, produktId: "pakiet-rodzinny", serwis: "e-kancelaria" },
    }), db);
    expect(odp.status).toBe(200);
    expect(rezerwacje(db)).toEqual([]);
    const b = await zamow(db, "pakiet-rodzinny", "kancelaria@example.com", { firma: "Kancelaria Test" });
    expect(b.odp.status).toBe(200);
  });

  it("N2: wygaśnięcie starszej sesji nie zwalnia rezerwacji odnowionej przez ponowne otwarcie kasy", async () => {
    const { db, a } = await dwaZamowienia();
    const staraSesja = Math.floor(Date.now() / 1000) - 600;
    await otworzKase(db, a.zamowienieId, a.token);
    await webhook(zdarzenie("checkout.session.expired", {
      id: "cs_stara", created: staraSesja, status: "expired",
      metadata: { zamowienieId: a.zamowienieId, produktId: "pakiet-rodzinny" },
    }), db);
    expect(rezerwacje(db)).toHaveLength(1);
  });

  it("N2: bez zdarzenia expired rezerwacja wygasa po 45 min i nowe zamówienie ją przejmuje", async () => {
    const { db, a } = await dwaZamowienia();
    db.surowa.prepare("UPDATE abonament_rezerwacje SET wygasa_at = ?").run(Date.now() - 1);
    const b = await zamow(db, "pakiet-rodzinny", "kancelaria@example.com", { firma: "Kancelaria Test" });
    expect(b.odp.status).toBe(200);
    expect(rezerwacje(db)[0].zamowienie_id).toBe(b.tresc.zamowienieId);
    expect(rezerwacje(db)[0].zamowienie_id).not.toBe(a.zamowienieId);
  });

  it("N5: async_payment_failed przed completed z płatnością oczekującą nie zostawia rezerwacji ani stanu oczekiwania", async () => {
    const { db, a } = await dwaZamowienia();
    mockFetch();
    const meta = { zamowienieId: a.zamowienieId, produktId: "pakiet-rodzinny", serwis: "e-kancelaria" };
    await webhook(zdarzenie("checkout.session.async_payment_failed", { id: "cs_sepa", payment_status: "unpaid", metadata: meta }), db);
    const pozno = await webhook(sesja(a.zamowienieId, "pakiet-rodzinny", { id: "cs_sepa", payment_status: "unpaid" }), db);
    expect(await pozno.json()).toMatchObject({ pominiete: true, powod: "platnosc_nieudana" });
    expect(wiersz(db, "SELECT platnosc, stripe_session_id FROM zamowienia_produktow WHERE id = ?", a.zamowienieId))
      .toEqual({ platnosc: null, stripe_session_id: null });
    db.surowa.prepare("UPDATE abonament_rezerwacje SET wygasa_at = ?").run(Date.now() - 1);
    expect((await zamow(db, "pakiet-rodzinny", "kancelaria@example.com", { firma: "Kancelaria Test" })).odp.status).toBe(200);
  });

  it("N5: płatność w rozliczeniu trzyma rezerwację z terminem (21 dni), nie bezterminowo; druga kasa zamówienia 409", async () => {
    const { db, a } = await dwaZamowienia();
    mockFetch();
    await webhook(sesja(a.zamowienieId, "pakiet-rodzinny", { id: "cs_sepa2", payment_status: "unpaid" }), db);
    const [r] = rezerwacje(db);
    expect(r.wygasa_at).not.toBeNull();
    expect(r.wygasa_at! - Date.now()).toBeGreaterThan(20 * 24 * 60 * 60 * 1000);
    const kasa = await otworzKase(db, a.zamowienieId, a.token);
    expect(kasa.status).toBe(409);
    expect(await kasa.json()).toMatchObject({ kod: "platnosc_w_toku" });
  });

  it("cron zwalnia bezterminową rezerwację bez trwającego abonamentu po dobie", async () => {
    const db = bazaD1();
    db.surowa.prepare("INSERT INTO abonament_rezerwacje (email, zamowienie_id, wygasa_at, updated_at) VALUES ('x@example.com', 'z-bez', NULL, ?)")
      .run(Date.now() - 25 * 60 * 60 * 1000);
    db.surowa.prepare("INSERT INTO abonament_rezerwacje (email, zamowienie_id, wygasa_at, updated_at) VALUES ('y@example.com', 'z-akt', NULL, ?)")
      .run(Date.now() - 25 * 60 * 60 * 1000);
    db.surowa.prepare(
      `INSERT INTO abonamenty (id, zamowienie_id, email, produkt_id, status, plan_analizy, okres_od, created_at, updated_at)
       VALUES ('a-akt', 'z-akt', 'y@example.com', 'pakiet-rodzinny', 'aktywny', 'pro', ?, ?, ?)`,
    ).run(Date.now(), Date.now(), Date.now());
    mockFetch();
    await przypomnijObsluge(srodowisko(db));
    expect(rezerwacje(db).map((r) => r.zamowienie_id)).toEqual(["z-akt"]);
  });
});
