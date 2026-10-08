import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import {
  cenaProduktu, nowyKluczApi, okresAbonamentu, opisKwoty, platnoscZgodna, produkt, PRODUKTY, WZORZEC_KLUCZA_API,
} from "../src/lib/produkty";
import { atrapaFetch, bazaD1, kontekst, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./atrapy";
import {
  ciasteczko, post, rodzajePoczty, sesja, ustawCene, webhook, wiersz, wiersze, wywolaj, zamow, zdarzenie, ZGODY,
} from "./sprzedaz";

afterEach(() => vi.unstubAllGlobals());

// ─── Ceny i okresy (logika czysta) ──────────────────────────────────────

describe("Katalog produktów: nazwy, zakresy i ceny ze strony", () => {
  it("LexArena i VIP mają ceny ze strony, abonamenty B2B i Pakiet rodzinny nie mają ceny w kodzie", () => {
    expect(PRODUKTY["lexarena-solo"].cenaGr).toBe(79_900);
    expect(PRODUKTY["lexarena-live"].cenaGr).toBe(149_900);
    expect(PRODUKTY["lexarena-premium"].cenaGr).toBe(249_900);
    expect(PRODUKTY["lexarena-solo"].cenaWczesnaGr).toBe(47_900);
    expect(PRODUKTY["lexarena-live"].cenaWczesnaGr).toBe(89_900);
    expect(PRODUKTY["lexarena-premium"].cenaWczesnaGr).toBe(149_900);
    expect(PRODUKTY["analiza-vip"].cenaGr).toBe(100_000);
    for (const id of ["b2b-starter", "b2b-professional", "b2b-enterprise", "pakiet-rodzinny"]) {
      expect(PRODUKTY[id].cenaGr).toBeNull();
    }
  });

  it("limity miesięczne abonamentów zgodne z opisem: 50, 500, bez limitu, bez limitu", () => {
    expect(PRODUKTY["b2b-starter"].abonament?.limitMiesieczny).toBe(50);
    expect(PRODUKTY["b2b-professional"].abonament?.limitMiesieczny).toBe(500);
    expect(PRODUKTY["b2b-enterprise"].abonament?.limitMiesieczny).toBeNull();
    expect(PRODUKTY["pakiet-rodzinny"].abonament?.limitMiesieczny).toBeNull();
    expect(PRODUKTY["pakiet-rodzinny"].abonament?.api).toBe(false);
  });

  it("produkt() rozpoznaje tylko znane identyfikatory", () => {
    expect(produkt("lexarena-solo")?.nazwa).toBe("LexArena Solo");
    expect(produkt("toString")).toBeNull();
    expect(produkt(7)).toBeNull();
  });

  it("opisKwoty zapisuje kwoty jak strona (twarda spacja): 799 zł, 1 499 zł, 49 €, 12,50 zł", () => {
    expect(opisKwoty(79_900, "pln")).toBe("799\u00a0zł");
    expect(opisKwoty(149_900, "pln")).toBe("1\u00a0499\u00a0zł");
    expect(opisKwoty(4_900, "eur")).toBe("49\u00a0€");
    expect(opisKwoty(1_250, "pln")).toBe("12,50\u00a0zł");
  });

  it("platnoscZgodna wymaga tej samej kwoty i waluty", () => {
    const zam = { kwota_gr: 47_900, waluta: "pln" };
    expect(platnoscZgodna(zam, { amount_total: 47_900, currency: "pln" })).toBe(true);
    expect(platnoscZgodna(zam, { amount_total: 47_900, currency: "PLN" })).toBe(true);
    expect(platnoscZgodna(zam, { amount_total: 79_900, currency: "pln" })).toBe(false);
    expect(platnoscZgodna(zam, { amount_total: 47_900, currency: "eur" })).toBe(false);
    expect(platnoscZgodna(zam, {})).toBe(false);
  });

  it("okresAbonamentu: miesięczne okna od dnia zakupu, skracane w krótkich miesiącach", () => {
    const start = Date.UTC(2026, 0, 31, 10, 0);
    expect(okresAbonamentu(start, Date.UTC(2026, 1, 15))).toEqual({ od: start, do: Date.UTC(2026, 1, 28, 10, 0) });
    expect(okresAbonamentu(start, Date.UTC(2026, 2, 1))).toEqual({ od: Date.UTC(2026, 1, 28, 10, 0), do: Date.UTC(2026, 2, 31, 10, 0) });
    expect(okresAbonamentu(start, Date.UTC(2026, 3, 30, 10, 0))).toEqual({ od: Date.UTC(2026, 3, 30, 10, 0), do: Date.UTC(2026, 4, 31, 10, 0) });
    expect(okresAbonamentu(start, start - 1000).od).toBe(start);
  });

  it("nowyKluczApi daje klucz o stałym wzorcu i prefiks z jego początku", () => {
    const a = nowyKluczApi();
    const b = nowyKluczApi();
    expect(a.jawny).toMatch(WZORZEC_KLUCZA_API);
    expect(a.prefiks).toBe(a.jawny.slice(0, 12));
    expect(a.jawny).not.toBe(b.jawny);
  });
});

describe("cenaProduktu: cena obowiązująca dla produktu i adresu", () => {
  it("abonament bez ceny w produkty_ceny nie jest do kupienia, z ceną dostaje walutę z tabeli", async () => {
    const db = bazaD1();
    const starter = PRODUKTY["b2b-starter"];
    expect(await cenaProduktu(db as never, starter)).toBeNull();
    ustawCene(db, "b2b-starter", 4_900, "eur");
    expect(await cenaProduktu(db as never, starter)).toEqual({ kwotaGr: 4_900, bazaGr: 4_900, waluta: "eur", rabat: null });
  });

  it("LexArena: lista oczekujących daje cenę early-access raz, potem cenę pełną", async () => {
    const db = bazaD1();
    const solo = PRODUKTY["lexarena-solo"];
    expect((await cenaProduktu(db as never, solo, "ola@example.com"))?.kwotaGr).toBe(79_900);
    db.surowa.prepare("INSERT INTO lexarena_lista (email, created_at) VALUES ('ola@example.com', ?)").run(Date.now());
    expect(await cenaProduktu(db as never, solo, "OLA@example.com")).toEqual({ kwotaGr: 47_900, bazaGr: 79_900, waluta: "pln", rabat: "early-access" });
    db.surowa.prepare("UPDATE lexarena_lista SET wykorzystano_at = ?").run(Date.now());
    expect((await cenaProduktu(db as never, solo, "ola@example.com"))?.kwotaGr).toBe(79_900);
  });

  it("rabat early-access dotyczy tylko LexArena", async () => {
    const db = bazaD1();
    db.surowa.prepare("INSERT INTO lexarena_lista (email, created_at) VALUES ('ola@example.com', ?)").run(Date.now());
    expect((await cenaProduktu(db as never, PRODUKTY["analiza-vip"], "ola@example.com"))?.rabat).toBeNull();
  });
});

// ─── Zamówienie ─────────────────────────────────────────────────────────

describe("POST /produkty/zamow", () => {
  it("bez wymaganych zgód: 400 brak_zgod, nic nie zapisano", async () => {
    const db = bazaD1();
    ustawCene(db, "b2b-starter", 4_900);
    const odp = await post("/produkty/zamow", { produkt: "b2b-starter", email: "a@example.com", zgody: { ...ZGODY, utrataOdstapienia: false }, dane: { firma: "Kancelaria Test" } }, db);
    expect(odp.status).toBe(400);
    expect((await odp.json() as { kod: string }).kod).toBe("brak_zgod");
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM zamowienia_produktow").n).toBe(0);
  });

  it("produkt bez ceny na stronie i w tabeli: 409 niedostepny", async () => {
    const { odp, tresc } = await zamow(bazaD1(), "b2b-starter", "a@example.com", { firma: "Kancelaria Test" });
    expect(odp.status).toBe(409);
    expect(tresc.kod).toBe("niedostepny");
  });

  it("nieznany produkt i zły adres e-mail: 400", async () => {
    const db = bazaD1();
    expect((await post("/produkty/zamow", { produkt: "nie-ma", email: "a@example.com", zgody: ZGODY }, db)).status).toBe(400);
    expect((await post("/produkty/zamow", { produkt: "lexarena-solo", email: "zly", zgody: ZGODY }, db)).status).toBe(400);
  });

  it("abonament B2B wymaga nazwy firmy i poprawnego NIP, zapisuje zamówienie w walucie z tabeli", async () => {
    const db = bazaD1();
    ustawCene(db, "b2b-starter", 4_900, "eur");
    expect((await zamow(db, "b2b-starter", "a@example.com", {})).odp.status).toBe(400);
    expect((await zamow(db, "b2b-starter", "a@example.com", { firma: "Kancelaria Test", nip: "123" })).odp.status).toBe(400);
    const { odp, tresc } = await zamow(db, "b2b-starter", "A@Example.com", { firma: "Kancelaria Test", nip: "123-456-32-18" });
    expect(odp.status).toBe(200);
    expect(tresc).toMatchObject({ kwotaGr: 4_900, waluta: "eur", rabat: null });
    const z = wiersz<Record<string, unknown>>(db, "SELECT * FROM zamowienia_produktow WHERE id = ?", tresc.zamowienieId);
    expect(z).toMatchObject({ produkt_id: "b2b-starter", rodzaj: "abonament", email: "a@example.com", status: "oczekuje", waluta: "eur", kwota_gr: 4_900 });
    expect(JSON.parse(z.dane as string)).toEqual({ firma: "Kancelaria Test", nip: "1234563218" });
    expect(JSON.parse(z.zgody as string)).toMatchObject({ regulamin: true, utrataOdstapienia: true, zadanieSwiadczenia: true });
    expect(z.zgody_wersja).toBe(ZGODY.wersja);
  });

  it("LexArena: adres z listy oczekujących płaci cenę early-access wpisaną na stronie", async () => {
    const db = bazaD1();
    db.surowa.prepare("INSERT INTO lexarena_lista (email, created_at) VALUES ('ola@example.com', ?)").run(Date.now());
    const { tresc } = await zamow(db, "lexarena-live", "ola@example.com");
    expect(tresc).toMatchObject({ kwotaGr: 89_900, rabat: "early-access", waluta: "pln" });
    expect((await zamow(db, "lexarena-live", "inny@example.com")).tresc).toMatchObject({ kwotaGr: 149_900, rabat: null });
  });

  it("konto z aktywnym abonamentem nie kupuje drugiego: 409 ma_abonament", async () => {
    const db = bazaD1();
    ustawCene(db, "b2b-starter", 4_900);
    db.surowa.prepare(
      `INSERT INTO abonamenty (id, zamowienie_id, email, produkt_id, status, plan_analizy, okres_od, created_at, updated_at)
       VALUES ('a1', 'z1', 'a@example.com', 'b2b-starter', 'aktywny', 'pro', ?, ?, ?)`,
    ).run(Date.now(), Date.now(), Date.now());
    const { odp, tresc } = await zamow(db, "b2b-starter", "a@example.com", { firma: "Kancelaria Test" });
    expect(odp.status).toBe(409);
    expect(tresc.kod).toBe("ma_abonament");
  });

  it("analiza VIP: wymaga rodzaju sprawy i opisu, zakłada nieopłaconą sprawę w pakiecie sprawy", async () => {
    const db = bazaD1();
    expect((await zamow(db, "analiza-vip", "a@example.com", { kategoria: "windykacja", opis: "krótki" })).odp.status).toBe(400);
    expect((await zamow(db, "analiza-vip", "a@example.com", { kategoria: "zla", opis: "x".repeat(60) })).odp.status).toBe(400);
    const opis = "Pozwany nie zapłacił należności z faktury, sąd wydał nakaz zapłaty, chcę wnieść sprzeciw.";
    const { odp, tresc } = await zamow(db, "analiza-vip", "a@example.com", { kategoria: "windykacja", opis });
    expect(odp.status).toBe(200);
    expect(tresc).toMatchObject({ kwotaGr: 100_000, waluta: "pln" });
    const sprawa = wiersz<Record<string, unknown>>(db, "SELECT * FROM cases WHERE id = ?", tresc.caseId);
    expect(sprawa).toMatchObject({ status: "pending", plan: "pakiet-sprawy", category: "windykacja", email: "a@example.com" });
    expect(JSON.parse(sprawa.answers as string)).toEqual({ opis });
    expect(sprawa.access_token).toBe(tresc.caseToken);
    expect(JSON.parse(wiersz<{ dane: string }>(db, "SELECT dane FROM zamowienia_produktow WHERE id = ?", tresc.zamowienieId).dane)).toEqual({ kategoria: "windykacja" });
  });
});

describe("Dane sesji płatności i stan zamówienia", () => {
  it("GET /internal/produkty/zamowienie wymaga sekretu i tokenu zamówienia", async () => {
    const db = bazaD1();
    const { tresc } = await zamow(db, "lexarena-solo");
    const sciezka = `/internal/produkty/zamowienie/${tresc.zamowienieId}?token=${tresc.token}`;
    expect((await wywolaj(sciezka, {}, db)).status).toBe(401);
    expect((await wywolaj(`/internal/produkty/zamowienie/${tresc.zamowienieId}?token=zly`, { headers: { "X-Worker-Secret": SEKRET_WORKERA } }, db)).status).toBe(404);
    const odp = await wywolaj(sciezka, { headers: { "X-Worker-Secret": SEKRET_WORKERA } }, db);
    expect(odp.status).toBe(200);
    expect(await odp.json()).toMatchObject({ ok: true, produktId: "lexarena-solo", kwotaGr: 79_900, waluta: "pln", okres: null });
  });

  it("abonament dostaje okres month, opłacone zamówienie nie wraca do płatności", async () => {
    const db = bazaD1();
    ustawCene(db, "pakiet-rodzinny", 2_900, "pln");
    const { tresc } = await zamow(db, "pakiet-rodzinny");
    const sciezka = `/internal/produkty/zamowienie/${tresc.zamowienieId}?token=${tresc.token}`;
    expect(await (await wywolaj(sciezka, { headers: { "X-Worker-Secret": SEKRET_WORKERA } }, db)).json()).toMatchObject({ okres: "month", kwotaGr: 2_900 });
    db.surowa.prepare("UPDATE zamowienia_produktow SET status = 'oplacone'").run();
    expect((await wywolaj(sciezka, { headers: { "X-Worker-Secret": SEKRET_WORKERA } }, db)).status).toBe(409);
  });

  it("zamówienie VIP po płatności zwraca sprawę i jej token oraz termin (do odsyłacza „Status analizy”)", async () => {
    const db = bazaD1();
    const { tresc } = await zamow(db, "analiza-vip", "a@example.com", { kategoria: "windykacja", opis: "x".repeat(60) });
    atrapaFetch();
    await webhook(sesja(tresc.zamowienieId as string, "analiza-vip", { subscription: null, amount_total: 100_000, currency: "pln" }), db);
    const stan = await (await wywolaj(`/produkty/zamowienie/${tresc.zamowienieId}?token=${tresc.token}`, {}, db)).json() as { status: string; vip: { caseId: string; caseToken: string; terminDo: number } };
    expect(stan.status).toBe("oplacone");
    expect(stan.vip).toMatchObject({ caseId: tresc.caseId, caseToken: tresc.caseToken });
    expect(stan.vip.terminDo).toBeGreaterThan(Date.now() + 60 * 3600_000);
  });

  it("GET /produkty/zamowienie/:id wymaga tokenu; GET /oferta/produkty pokazuje dostępność", async () => {
    const db = bazaD1();
    ustawCene(db, "b2b-starter", 4_900);
    const { tresc } = await zamow(db, "lexarena-solo");
    expect((await wywolaj(`/produkty/zamowienie/${tresc.zamowienieId}?token=zly`, {}, db)).status).toBe(404);
    expect(await (await wywolaj(`/produkty/zamowienie/${tresc.zamowienieId}?token=${tresc.token}`, {}, db)).json()).toMatchObject({ status: "oczekuje" });
    const oferta = await (await wywolaj("/oferta/produkty", {}, db)).json() as { produkty: Array<{ id: string; dostepny: boolean; kwotaGr: number | null }> };
    const dostepny = Object.fromEntries(oferta.produkty.map((p) => [p.id, p.dostepny]));
    expect(dostepny).toMatchObject({ "b2b-starter": true, "b2b-professional": false, "lexarena-solo": true, "analiza-vip": true });
  });
});

// ─── Webhook: zakup ─────────────────────────────────────────────────────

describe("Webhook Stripe: opłacone zamówienie abonamentu", () => {
  async function przygotuj(produktId = "b2b-starter", grosze = 4_900) {
    const db = bazaD1();
    ustawCene(db, produktId, grosze, "eur");
    const { tresc } = await zamow(db, produktId, "kancelaria@example.com", { firma: "Kancelaria Test" });
    return { db, id: tresc.zamowienieId as string };
  }

  it("aktywuje abonament z limitem planu, zakłada konto i wysyła potwierdzenie, powiadomienie obsługi i weryfikację konta", async () => {
    const { db, id } = await przygotuj();
    atrapaFetch();
    const odp = await webhook(sesja(id, "b2b-starter"), db);
    expect(odp.status).toBe(200);
    expect(wiersz(db, "SELECT status, platnosc, stripe_subscription_id, stripe_customer_id FROM zamowienia_produktow WHERE id = ?", id))
      .toMatchObject({ status: "oplacone", platnosc: "oplacona", stripe_subscription_id: "sub_1", stripe_customer_id: "cus_1" });
    expect(wiersz(db, "SELECT status, limit_miesieczny, plan_analizy, produkt_id, stripe_subscription_id FROM abonamenty WHERE zamowienie_id = ?", id))
      .toMatchObject({ status: "aktywny", limit_miesieczny: 50, plan_analizy: "pro", produkt_id: "b2b-starter", stripe_subscription_id: "sub_1" });
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users WHERE email = 'kancelaria@example.com'").n).toBe(1);
    expect(rodzajePoczty(db).sort()).toEqual(["signup-verify", "zamowienie-produktu", "zamowienie-produktu-operator"]);
    expect(wiersz(db, "SELECT typ, sprawa_id FROM stripe_zdarzenia")).toMatchObject({ typ: "checkout.session.completed", sprawa_id: id });
  });

  it("potwierdzenie dla klienta zawiera zakres ze strony i oświadczenia z art. 38 pkt 13, mail obsługi — czynności ręczne", async () => {
    const { db, id } = await przygotuj("b2b-enterprise", 19_900);
    const wywolania = atrapaFetch();
    await webhook(sesja(id, "b2b-enterprise", { amount_total: 19_900 }), db);
    const maile = wywolania.filter((w) => w.adres.startsWith("https://api.resend.com/")).map((w) => JSON.parse(w.cialo) as { to: string[]; subject: string; html: string });
    const klient = maile.find((m) => m.to[0] === "kancelaria@example.com" && m.subject.startsWith("Potwierdzenie zamówienia"))!;
    expect(klient.html).toContain("Nielimitowane analizy");
    expect(klient.html).toContain("Umowa NDA");
    expect(klient.html).toContain("żądanie rozpoczęcia świadczenia");
    expect(klient.html).toContain("prawo odstąpienia od umowy wygasa");
    const obsluga = maile.find((m) => m.to[0] === "support@e-kancelaria.app")!;
    expect(obsluga.subject).toContain("Enterprise");
    expect(obsluga.html).toContain("Własny model (fine-tuning)");
    expect(obsluga.html).toContain("On-premise opcja");
    expect(wiersz(db, "SELECT obsluga_status, obsluga_termin_do FROM zamowienia_produktow WHERE id = ?", id)).toMatchObject({ obsluga_status: "nowe", obsluga_termin_do: null });
    expect(wiersz<{ limit_miesieczny: number | null }>(db, "SELECT limit_miesieczny FROM abonamenty").limit_miesieczny).toBeNull();
  });

  it("powtórzona dostawa tego samego zdarzenia nie tworzy drugiego abonamentu ani drugiej poczty", async () => {
    const { db, id } = await przygotuj();
    atrapaFetch();
    const zd = sesja(id, "b2b-starter");
    await webhook(zd, db);
    const poczta = rodzajePoczty(db).length;
    expect((await webhook(zd, db)).status).toBe(200);
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM abonamenty").n).toBe(1);
    expect(rodzajePoczty(db)).toHaveLength(poczta);
  });

  it("druga sesja tego samego zamówienia: alert obsługi, brak drugiego abonamentu", async () => {
    const { db, id } = await przygotuj();
    atrapaFetch();
    await webhook(sesja(id, "b2b-starter"), db);
    await webhook(sesja(id, "b2b-starter", { id: "cs_test_druga", subscription: "sub_2" }), db);
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM abonamenty").n).toBe(1);
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM poczta_dziennik WHERE rodzaj = 'alert-operatora'").n).toBe(1);
  });

  it("kwota albo waluta niezgodna z zamówieniem: alert, abonament nieuruchomiony", async () => {
    const { db, id } = await przygotuj();
    atrapaFetch();
    await webhook(sesja(id, "b2b-starter", { amount_total: 100 }), db);
    await webhook(sesja(id, "b2b-starter", { currency: "pln" }), db);
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM abonamenty").n).toBe(0);
    expect(wiersz<{ status: string }>(db, "SELECT status FROM zamowienia_produktow WHERE id = ?", id).status).toBe("oczekuje");
    expect(rodzajePoczty(db)).toEqual(["alert-operatora", "alert-operatora"]);
  });

  it("płatność z opóźnionym rozliczeniem: dostęp dopiero po async_payment_succeeded", async () => {
    const { db, id } = await przygotuj();
    atrapaFetch();
    await webhook(sesja(id, "b2b-starter", { payment_status: "unpaid" }), db);
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM abonamenty").n).toBe(0);
    expect(wiersz(db, "SELECT status, platnosc FROM zamowienia_produktow WHERE id = ?", id)).toMatchObject({ status: "oczekuje", platnosc: "oczekuje" });
    await webhook(zdarzenie("checkout.session.async_payment_succeeded", {
      id: `cs_test_${id.slice(0, 8)}`, payment_status: "paid", customer: "cus_1", subscription: "sub_1", amount_total: 4_900, currency: "eur",
      metadata: { zamowienieId: id, produktId: "b2b-starter" },
    }), db);
    expect(wiersz<{ status: string }>(db, "SELECT status FROM abonamenty").status).toBe("aktywny");
  });

  it("nieudana płatność odroczona oznacza zamówienie jako nieudane, a ponowna sesja je opłaca", async () => {
    const { db, id } = await przygotuj();
    atrapaFetch();
    await webhook(sesja(id, "b2b-starter", { payment_status: "unpaid" }), db);
    await webhook(zdarzenie("checkout.session.async_payment_failed", { id: `cs_test_${id.slice(0, 8)}`, metadata: { zamowienieId: id } }), db);
    expect(wiersz(db, "SELECT status, platnosc FROM zamowienia_produktow WHERE id = ?", id)).toMatchObject({ status: "nieudane", platnosc: "nieudana" });
    await webhook(sesja(id, "b2b-starter", { id: "cs_test_ponowna", subscription: "sub_2" }), db);
    expect(wiersz(db, "SELECT status, stripe_session_id FROM zamowienia_produktow WHERE id = ?", id)).toMatchObject({ status: "oplacone", stripe_session_id: "cs_test_ponowna" });
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM abonamenty").n).toBe(1);
  });
});

describe("Webhook Stripe: LexArena i analiza VIP", () => {
  it("LexArena Solo: dostęp na 90 dni z limitem 1 sesji i 20 rund, rabat early-access zużyty", async () => {
    const db = bazaD1();
    db.surowa.prepare("INSERT INTO lexarena_lista (email, created_at) VALUES ('ola@example.com', ?)").run(Date.now());
    const { tresc } = await zamow(db, "lexarena-solo", "ola@example.com");
    atrapaFetch();
    const przed = Date.now();
    await webhook(sesja(tresc.zamowienieId as string, "lexarena-solo", { subscription: null, amount_total: 47_900, currency: "pln", payment_intent: "pi_1" }), db);
    const d = wiersz<{ sesji_limit: number; rund_limit: number; dostep_do: number }>(db, "SELECT * FROM lexarena_dostepy");
    expect(d).toMatchObject({ sesji_limit: 1, rund_limit: 20 });
    expect(d.dostep_do).toBeGreaterThanOrEqual(przed + 90 * 24 * 3600_000);
    expect(d.dostep_do).toBeLessThan(przed + 91 * 24 * 3600_000);
    expect(wiersz<{ wykorzystano_at: number | null }>(db, "SELECT wykorzystano_at FROM lexarena_lista").wykorzystano_at).not.toBeNull();
    expect(wiersz(db, "SELECT obsluga_status FROM zamowienia_produktow")).toMatchObject({ obsluga_status: null });
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM abonamenty").n).toBe(0);
  });

  it("LexArena Live: termin 48 h na debrief trafia do obsługi z czynnościami ręcznymi", async () => {
    const db = bazaD1();
    const { tresc } = await zamow(db, "lexarena-live", "ola@example.com");
    const wywolania = atrapaFetch();
    const przed = Date.now();
    await webhook(sesja(tresc.zamowienieId as string, "lexarena-live", { subscription: null, amount_total: 149_900, currency: "pln" }), db);
    const z = wiersz<{ obsluga_status: string; obsluga_termin_do: number }>(db, "SELECT obsluga_status, obsluga_termin_do FROM zamowienia_produktow");
    expect(z.obsluga_status).toBe("nowe");
    expect(z.obsluga_termin_do).toBeGreaterThanOrEqual(przed + 48 * 3600_000);
    const obsluga = wywolania.filter((w) => w.adres.startsWith("https://api.resend.com/")).map((w) => JSON.parse(w.cialo) as { to: string[]; html: string }).find((m) => m.to[0] === "support@e-kancelaria.app")!;
    expect(obsluga.html).toContain("Debrief z prawnikiem-supervisorem");
  });

  it("analiza VIP: sprawa przechodzi do paid, trafia do analizy, obsługa dostaje termin 72 h", async () => {
    const db = bazaD1();
    const opis = "Pozwany nie zapłacił należności z faktury, sąd wydał nakaz zapłaty, chcę wnieść sprzeciw.";
    const { tresc } = await zamow(db, "analiza-vip", "a@example.com", { kategoria: "windykacja", opis });
    const wywolania = atrapaFetch();
    const przed = Date.now();
    await webhook(sesja(tresc.zamowienieId as string, "analiza-vip", { subscription: null, amount_total: 100_000, currency: "pln", payment_intent: "pi_vip" }), db);
    expect(wiersz(db, "SELECT status, platnosc, plan FROM cases WHERE id = ?", tresc.caseId)).toMatchObject({ status: "analyzing", platnosc: "oplacona", plan: "pakiet-sprawy" });
    const zlecenia = wywolania.filter((w) => w.adres === "https://most.test/silnik/zlec");
    expect(zlecenia).toHaveLength(1);
    expect(JSON.parse(zlecenia[0].cialo)).toMatchObject({ sprawa_id: tresc.caseId, plan: "pakiet-sprawy", kategoria: "windykacja" });
    const z = wiersz<{ obsluga_termin_do: number; user_id: string | null }>(db, "SELECT obsluga_termin_do, user_id FROM zamowienia_produktow");
    expect(z.obsluga_termin_do).toBeGreaterThanOrEqual(przed + 72 * 3600_000);
    expect(z.user_id).not.toBeNull();
    expect(wiersz<{ user_id: string }>(db, "SELECT user_id FROM cases WHERE id = ?", tresc.caseId).user_id).toBe(z.user_id);
  });

  it("cron przypomina o zbliżającym się terminie zamówienia raz", async () => {
    const db = bazaD1();
    const { tresc } = await zamow(db, "analiza-vip", "a@example.com", { kategoria: "windykacja", opis: "x".repeat(60) });
    atrapaFetch();
    await webhook(sesja(tresc.zamowienieId as string, "analiza-vip", { subscription: null, amount_total: 100_000, currency: "pln" }), db);
    const termin = (h: number) => db.surowa.prepare("UPDATE zamowienia_produktow SET obsluga_termin_do = ?, obsluga_przypomniano = NULL").run(Date.now() + h * 3600_000);
    const cron = async () => {
      const ctx = kontekst();
      await worker.scheduled({ cron: "*/15 * * * *", scheduledTime: Date.now(), noRetry() {} } as ScheduledController, srodowisko(db), ctx as unknown as ExecutionContext);
      await ctx.dokoncz();
    };
    const alerty = () => wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM poczta_dziennik WHERE rodzaj = 'alert-operatora'").n;
    termin(30);
    await cron();
    expect(alerty()).toBe(0);
    termin(10);
    await cron();
    await cron();
    expect(alerty()).toBe(1);
    db.surowa.prepare("UPDATE zamowienia_produktow SET obsluga_status = 'zrealizowane', obsluga_przypomniano = NULL").run();
    await cron();
    expect(alerty()).toBe(1);
  });
});

// ─── Webhook: cykl życia abonamentu, zwroty ─────────────────────────────

describe("Webhook Stripe: faktury i subskrypcje abonamentu", () => {
  async function aktywny() {
    const db = bazaD1();
    ustawCene(db, "b2b-starter", 4_900, "eur");
    const { tresc } = await zamow(db, "b2b-starter", "kancelaria@example.com", { firma: "Kancelaria Test" });
    atrapaFetch();
    await webhook(sesja(tresc.zamowienieId as string, "b2b-starter", { payment_intent: null }), db);
    db.surowa.prepare("DELETE FROM poczta_dziennik").run();
    return { db, id: tresc.zamowienieId as string };
  }
  const stan = (db: BazaTestowa) => wiersz<{ status: string; oplacony_do: number | null }>(db, "SELECT status, oplacony_do FROM abonamenty");

  it("invoice.paid zapisuje płatność i okres, invoice.payment_failed daje zaległość z mailem, kolejna opłata ją zdejmuje", async () => {
    const { db } = await aktywny();
    atrapaFetch();
    const koniec = Math.floor(Date.now() / 1000) + 31 * 86400;
    await webhook(zdarzenie("invoice.payment_failed", { id: "in_1", subscription: "sub_1", attempt_count: 1 }), db);
    expect(stan(db).status).toBe("zalegly");
    expect(rodzajePoczty(db)).toEqual(["abonament-zalegly", "alert-operatora"]);
    await webhook(zdarzenie("invoice.paid", { id: "in_2", subscription: "sub_1", payment_intent: "pi_2", amount_paid: 4_900, lines: { data: [{ period: { start: koniec - 31 * 86400, end: koniec } }] } }), db);
    expect(stan(db)).toMatchObject({ status: "aktywny", oplacony_do: koniec * 1000 });
    expect(wiersz(db, "SELECT faktura_id, payment_intent, kwota_gr FROM abonamenty_platnosci")).toMatchObject({ faktura_id: "in_2", payment_intent: "pi_2", kwota_gr: 4_900 });
  });

  it("faktura nowego formatu Stripe (parent.subscription_details) też trafia do abonamentu", async () => {
    const { db } = await aktywny();
    atrapaFetch();
    await webhook(zdarzenie("invoice.payment_failed", { id: "in_9", parent: { subscription_details: { subscription: "sub_1" } } }), db);
    expect(stan(db).status).toBe("zalegly");
  });

  it("subskrypcja obca (inny serwis na wspólnym koncie) jest pomijana bez skutków", async () => {
    const { db } = await aktywny();
    atrapaFetch();
    const odp = await webhook(zdarzenie("invoice.payment_failed", { id: "in_x", subscription: "sub_obca" }), db);
    expect(odp.status).toBe(200);
    expect(stan(db).status).toBe("aktywny");
    expect(rodzajePoczty(db)).toEqual([]);
  });

  it("rezygnacja: cancel_at_period_end daje status rezygnacja, jeden mail do klienta i jeden alert; powtórka nic nie dubluje", async () => {
    const { db } = await aktywny();
    atrapaFetch();
    const koniec = Math.floor(Date.now() / 1000) + 20 * 86400;
    const zd = (cancel: boolean) => zdarzenie("customer.subscription.updated", { id: "sub_1", cancel_at_period_end: cancel, current_period_end: koniec });
    await webhook(zd(true), db);
    await webhook(zd(true), db);
    expect(stan(db)).toMatchObject({ status: "rezygnacja", oplacony_do: koniec * 1000 });
    expect(rodzajePoczty(db)).toEqual(["abonament-rezygnacja", "alert-operatora"]);
    await webhook(zd(false), db);
    expect(stan(db).status).toBe("aktywny");
  });

  it("zakończenie subskrypcji: status zakonczony, klucze API unieważnione, mail do klienta raz", async () => {
    const { db } = await aktywny();
    atrapaFetch();
    const aid = wiersz<{ id: string }>(db, "SELECT id FROM abonamenty").id;
    db.surowa.prepare("INSERT INTO abonamenty_klucze (id, abonament_id, prefiks, skrot, created_at) VALUES ('k1', ?, 'ek_live_abcd', 'skrot', ?)").run(aid, Date.now());
    await webhook(zdarzenie("customer.subscription.deleted", { id: "sub_1" }), db);
    await webhook(zdarzenie("customer.subscription.deleted", { id: "sub_1" }), db);
    expect(stan(db).status).toBe("zakonczony");
    expect(wiersz<{ uniewazniono_at: number | null }>(db, "SELECT uniewazniono_at FROM abonamenty_klucze").uniewazniono_at).not.toBeNull();
    expect(rodzajePoczty(db)).toEqual(["abonament-zakonczony"]);
  });

  it("pełny zwrot płatności abonamentu: abonament zakończony, klucze API unieważnione, mail i alert, subskrypcja do anulowania", async () => {
    const { db } = await aktywny();
    atrapaFetch();
    const aid = wiersz<{ id: string }>(db, "SELECT id FROM abonamenty").id;
    db.surowa.prepare("INSERT INTO abonamenty_klucze (id, abonament_id, prefiks, skrot, created_at) VALUES ('k1', ?, 'ek_live_abcd', 'skrot', ?)").run(aid, Date.now());
    await webhook(zdarzenie("invoice.paid", { id: "in_5", subscription: "sub_1", payment_intent: "pi_5", amount_paid: 4_900 }), db);
    db.surowa.prepare("DELETE FROM poczta_dziennik").run();
    const odp = await webhook(zdarzenie("charge.refunded", { id: "ch_1", payment_intent: "pi_5", invoice: "in_5", amount: 4_900, amount_refunded: 4_900, refunded: true }), db);
    expect(await odp.json()).toMatchObject({ ok: true, anulujSubskrypcje: "sub_1" });
    expect(stan(db).status).toBe("zakonczony");
    expect(wiersz<{ zakonczono_at: number | null }>(db, "SELECT zakonczono_at FROM abonamenty").zakonczono_at).not.toBeNull();
    expect(wiersz<{ uniewazniono_at: number | null }>(db, "SELECT uniewazniono_at FROM abonamenty_klucze").uniewazniono_at).not.toBeNull();
    expect(rodzajePoczty(db)).toEqual(["abonament-zakonczony", "alert-operatora"]);
  });

  it("pełny zwrot abonamentu: ponowiona dostawa wskazuje subskrypcję ponownie, bez drugiego maila; późniejsze subscription.deleted nic nie dubluje", async () => {
    const { db } = await aktywny();
    atrapaFetch();
    await webhook(zdarzenie("invoice.paid", { id: "in_6", subscription: "sub_1", payment_intent: "pi_6", amount_paid: 4_900 }), db);
    db.surowa.prepare("DELETE FROM poczta_dziennik").run();
    const zd = zdarzenie("charge.refunded", { id: "ch_6", payment_intent: "pi_6", amount: 4_900, amount_refunded: 4_900, refunded: true });
    await webhook(zd, db);
    const powtorka = await webhook(zd, db);
    expect(await powtorka.json()).toMatchObject({ powtorka: true, anulujSubskrypcje: "sub_1" });
    const inna = await webhook(zdarzenie("charge.refunded", { id: "ch_6", payment_intent: "pi_6", amount: 4_900, amount_refunded: 4_900, refunded: true }), db);
    expect(await inna.json()).toMatchObject({ anulujSubskrypcje: "sub_1" });
    await webhook(zdarzenie("customer.subscription.deleted", { id: "sub_1" }), db);
    expect(stan(db).status).toBe("zakonczony");
    expect(rodzajePoczty(db)).toEqual(["abonament-zakonczony", "alert-operatora", "alert-operatora"]);
  });

  it("częściowy zwrot abonamentu: dostęp bez zmian, tylko alert, bez anulowania subskrypcji", async () => {
    const { db } = await aktywny();
    atrapaFetch();
    await webhook(zdarzenie("invoice.paid", { id: "in_7", subscription: "sub_1", payment_intent: "pi_7", amount_paid: 4_900 }), db);
    db.surowa.prepare("DELETE FROM poczta_dziennik").run();
    const odp = await webhook(zdarzenie("charge.refunded", { id: "ch_7", payment_intent: "pi_7", amount: 4_900, amount_refunded: 900, refunded: false }), db);
    const tresc = await odp.json() as Record<string, unknown>;
    expect(tresc.anulujSubskrypcje).toBeUndefined();
    expect(stan(db).status).toBe("aktywny");
    expect(rodzajePoczty(db)).toEqual(["alert-operatora"]);
  });

  it("pełny zwrot płatności wskazanej tylko przez klienta Stripe nie kończy abonamentu, a alarmuje obsługę (PŁ-06)", async () => {
    const db = bazaD1();
    ustawCene(db, "pakiet-rodzinny", 9_900, "pln");
    const { tresc } = await zamow(db, "pakiet-rodzinny", "rodzina@example.com");
    atrapaFetch();
    await webhook(sesja(tresc.zamowienieId as string, "pakiet-rodzinny", { amount_total: 9_900, currency: "pln", customer: "cus_r", subscription: "sub_r" }), db);
    db.surowa.prepare("DELETE FROM poczta_dziennik").run();
    // Konto Stripe jest wspólne z innymi serwisami: zwrot cudzej płatności tego samego klienta.
    const odp = await webhook(zdarzenie("charge.refunded", {
      id: "ch_r", customer: "cus_r", payment_intent: "pi_r", amount: 9_900, amount_refunded: 9_900, refunded: true,
      metadata: { serwis: "inny-serwis" },
    }), db);
    expect((await odp.json() as Record<string, unknown>).anulujSubskrypcje).toBeUndefined();
    expect(stan(db).status).toBe("aktywny");
    expect(rodzajePoczty(db)).toEqual(["alert-operatora"]);
  });

  it("faktura pierwszej płatności dostarczona przed sesją Checkout jest zapisana, a późniejszy zwrot trafia do zamówienia", async () => {
    const db = bazaD1();
    ustawCene(db, "b2b-starter", 4_900, "eur");
    const { tresc } = await zamow(db, "b2b-starter", "kancelaria@example.com", { firma: "Kancelaria Test" });
    const id = tresc.zamowienieId as string;
    atrapaFetch();
    await webhook(zdarzenie("invoice.paid", {
      id: "in_pierwsza", subscription: "sub_1", payment_intent: "pi_pierwsza", amount_paid: 4_900,
      subscription_details: { metadata: { zamowienieId: id, serwis: "e-kancelaria" } },
    }), db);
    expect(wiersz(db, "SELECT faktura_id, zamowienie_id, abonament_id FROM abonamenty_platnosci")).toEqual({ faktura_id: "in_pierwsza", zamowienie_id: id, abonament_id: null });
    await webhook(sesja(id, "b2b-starter"), db);
    db.surowa.prepare("DELETE FROM poczta_dziennik").run();
    await webhook(zdarzenie("charge.refunded", { id: "ch_p", payment_intent: "pi_pierwsza", invoice: "in_pierwsza", amount: 4_900, amount_refunded: 4_900, refunded: true }), db);
    expect(rodzajePoczty(db)).toEqual(["abonament-zakonczony", "alert-operatora"]);
    expect(wiersz<{ platnosc: string }>(db, "SELECT platnosc FROM zamowienia_produktow WHERE id = ?", id).platnosc).toBe("zwrocona");
  });

  it("zwrot płatności bez powiązania z zamówieniem, fakturą ani PaymentIntent nie zmienia zamówienia (PŁ-06)", async () => {
    const { db, id } = await aktywny();
    atrapaFetch();
    await webhook(zdarzenie("charge.refunded", { id: "ch_k", customer: "cus_1", payment_intent: "pi_nieznany", amount: 4_900, amount_refunded: 1_000, refunded: false }), db);
    expect(rodzajePoczty(db)).toEqual(["alert-operatora"]);
    expect(wiersz<{ platnosc: string }>(db, "SELECT platnosc FROM zamowienia_produktow WHERE id = ?", id).platnosc).toBe("oplacona");
  });

  it("faktura bez śladu naszego zamówienia (cudza subskrypcja) nie zostawia nic w bazie", async () => {
    const { db } = await aktywny();
    atrapaFetch();
    await webhook(zdarzenie("invoice.paid", { id: "in_obca", subscription: "sub_obca", payment_intent: "pi_o", amount_paid: 100 }), db);
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM abonamenty_platnosci").n).toBe(0);
  });

  it("pełny zwrot za LexArena zamyka zamówienie i wygasza dostęp", async () => {
    const db = bazaD1();
    const { tresc } = await zamow(db, "lexarena-solo", "ola@example.com");
    atrapaFetch();
    await webhook(sesja(tresc.zamowienieId as string, "lexarena-solo", { subscription: null, amount_total: 79_900, currency: "pln", payment_intent: "pi_l" }), db);
    const odp = await webhook(zdarzenie("charge.refunded", { id: "ch_l", payment_intent: "pi_l", amount: 79_900, amount_refunded: 79_900, refunded: true }), db);
    expect((await odp.json() as Record<string, unknown>).anulujSubskrypcje).toBeUndefined();
    expect(wiersz(db, "SELECT status, platnosc FROM zamowienia_produktow")).toMatchObject({ status: "zwrocone", platnosc: "zwrocona" });
    expect(wiersz<{ dostep_do: number }>(db, "SELECT dostep_do FROM lexarena_dostepy").dostep_do).toBeLessThanOrEqual(Date.now());
  });

  it("częściowy zwrot za LexArena nie skraca dostępu, tylko alarmuje obsługę", async () => {
    const db = bazaD1();
    const { tresc } = await zamow(db, "lexarena-solo", "ola@example.com");
    atrapaFetch();
    await webhook(sesja(tresc.zamowienieId as string, "lexarena-solo", { subscription: null, amount_total: 79_900, currency: "pln", payment_intent: "pi_lc" }), db);
    const przed = wiersz<{ dostep_do: number }>(db, "SELECT dostep_do FROM lexarena_dostepy").dostep_do;
    db.surowa.prepare("DELETE FROM poczta_dziennik").run();
    await webhook(zdarzenie("charge.refunded", { id: "ch_lc", payment_intent: "pi_lc", amount: 79_900, amount_refunded: 10_000, refunded: false }), db);
    expect(wiersz<{ dostep_do: number }>(db, "SELECT dostep_do FROM lexarena_dostepy").dostep_do).toBe(przed);
    expect(wiersz(db, "SELECT status, platnosc FROM zamowienia_produktow")).toMatchObject({ status: "oplacone", platnosc: "zwrocona_czesciowo" });
    expect(rodzajePoczty(db)).toEqual(["alert-operatora"]);
  });

  it("spór płatności za produkt oznacza zamówienie i alarmuje obsługę", async () => {
    const db = bazaD1();
    const { tresc } = await zamow(db, "lexarena-solo", "ola@example.com");
    atrapaFetch();
    await webhook(sesja(tresc.zamowienieId as string, "lexarena-solo", { subscription: null, amount_total: 79_900, currency: "pln", payment_intent: "pi_s" }), db);
    db.surowa.prepare("DELETE FROM poczta_dziennik").run();
    await webhook(zdarzenie("charge.dispute.created", { id: "dp_1", payment_intent: "pi_s", reason: "fraudulent", amount: 79_900 }), db);
    expect(wiersz<{ platnosc: string }>(db, "SELECT platnosc FROM zamowienia_produktow").platnosc).toBe("spor");
    expect(rodzajePoczty(db)).toEqual(["alert-operatora"]);
  });
});

// ─── Dostęp w ramach abonamentu ─────────────────────────────────────────

describe("Abonament: stan, analizy w ramach limitu, klucze API, rezygnacja", () => {
  async function abonent(produktId = "b2b-starter", grosze = 4_900, nadpisz: Record<string, unknown> = {}) {
    const db = bazaD1();
    ustawCene(db, produktId, grosze, "eur");
    const { tresc } = await zamow(db, produktId, "kancelaria@example.com", { firma: "Kancelaria Test" });
    atrapaFetch();
    await webhook(sesja(tresc.zamowienieId as string, produktId, { amount_total: grosze, ...nadpisz }), db);
    const { cookie } = await ciasteczko(db, "kancelaria@example.com");
    return { db, cookie, zamowienieId: tresc.zamowienieId as string };
  }
  const dane = { kategoria: "windykacja", podtyp: "nakaz-zaplaty", opis: "Dostałem nakaz zapłaty na 2400 zł, umowa z 2019, ostatnia płatność 2020." };
  const zCookie = (cookie: string, dane: unknown = undefined) => ({
    method: dane === undefined ? "GET" : "POST", headers: { Cookie: cookie, "Content-Type": "application/json" },
    ...(dane === undefined ? {} : { body: JSON.stringify(dane) }),
  });

  it("GET /abonament bez sesji: 401; z sesją: plan, limit, zużycie, brak kluczy", async () => {
    const { db, cookie } = await abonent();
    expect((await wywolaj("/abonament", {}, db)).status).toBe(401);
    const d = await (await wywolaj("/abonament", zCookie(cookie), db)).json() as { abonament: Record<string, unknown> };
    expect(d.abonament).toMatchObject({ status: "aktywny", dostep: true, limit: 50, uzyte: 0, pozostalo: 50, klucze: [] });
    expect(d.abonament.produkt).toMatchObject({ id: "b2b-starter", nazwa: "Starter", api: true });
  });

  it("konto bez abonamentu: abonament null", async () => {
    const db = bazaD1();
    const { tresc } = await zamow(db, "lexarena-solo", "ola@example.com");
    atrapaFetch();
    await webhook(sesja(tresc.zamowienieId as string, "lexarena-solo", { subscription: null, amount_total: 79_900, currency: "pln" }), db);
    const { cookie } = await ciasteczko(db, "ola@example.com");
    expect(await (await wywolaj("/abonament", zCookie(cookie), db)).json()).toEqual({ abonament: null });
  });

  it("nowa analiza: sprawa paid w pakiecie planu bez płatności za sprawę, zlecenie do mostu, zużycie rośnie", async () => {
    const { db, cookie } = await abonent();
    const wywolania = atrapaFetch();
    const odp = await wywolaj("/abonament/analiza", zCookie(cookie, dane), db);
    expect(odp.status).toBe(200);
    const w = await odp.json() as { caseId: string; pozostalo: number };
    expect(w.pozostalo).toBe(49);
    expect(wiersz(db, "SELECT status, plan, platnosc, abonament_id, category, subtype FROM cases WHERE id = ?", w.caseId))
      .toMatchObject({ status: "analyzing", plan: "pro", platnosc: "abonament", category: "windykacja", subtype: "nakaz-zaplaty" });
    const zlecenie = wywolania.filter((x) => x.adres === "https://most.test/silnik/zlec");
    expect(zlecenie).toHaveLength(1);
    expect(JSON.parse(zlecenie[0].cialo)).toMatchObject({ sprawa_id: w.caseId, plan: "pro", odpowiedzi: { opis: dane.opis } });
  });

  it("limit miesięczny: po wyczerpaniu 429 limit_wyczerpany, nowy okres zaczyna się od zera", async () => {
    const { db, cookie } = await abonent();
    db.surowa.prepare("UPDATE abonamenty SET limit_miesieczny = 2").run();
    atrapaFetch();
    expect((await wywolaj("/abonament/analiza", zCookie(cookie, dane), db)).status).toBe(200);
    expect((await wywolaj("/abonament/analiza", zCookie(cookie, dane), db)).status).toBe(200);
    const trzecia = await wywolaj("/abonament/analiza", zCookie(cookie, dane), db);
    expect(trzecia.status).toBe(429);
    expect((await trzecia.json() as { kod: string }).kod).toBe("limit_wyczerpany");
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM cases WHERE abonament_id IS NOT NULL").n).toBe(2);
    // przesunięcie początku abonamentu o miesiąc: poprzednie analizy należą do wcześniejszego okresu
    db.surowa.prepare("UPDATE cases SET created_at = created_at - ?").run(35 * 86400_000);
    db.surowa.prepare("UPDATE abonamenty SET okres_od = okres_od - ?").run(35 * 86400_000);
    expect((await wywolaj("/abonament/analiza", zCookie(cookie, dane), db)).status).toBe(200);
  });

  it("Enterprise i Pakiet rodzinny nie mają limitu; Pakiet rodzinny zakłada analizy w pakiecie podstawowym", async () => {
    const { db, cookie } = await abonent("pakiet-rodzinny", 2_900);
    atrapaFetch();
    for (let i = 0; i < 4; i++) expect((await wywolaj("/abonament/analiza", zCookie(cookie, { ...dane, podtyp: undefined }), db)).status).toBe(200);
    expect(wiersze(db, "SELECT DISTINCT plan FROM cases WHERE abonament_id IS NOT NULL")).toEqual([{ plan: "basic" }]);
    expect(await (await wywolaj("/abonament", zCookie(cookie), db)).json()).toMatchObject({ abonament: { limit: null, pozostalo: null, uzyte: 4 } });
  });

  it("plan bez limitu: jednorazowy alert obsługi przy setnej analizie w okresie, bez blokady", async () => {
    const { db, cookie } = await abonent("pakiet-rodzinny", 2_900);
    atrapaFetch();
    const aid = wiersz<{ id: string }>(db, "SELECT id FROM abonamenty").id;
    const teraz = Date.now();
    const wstaw = db.surowa.prepare("INSERT INTO cases (id, email, category, status, plan, abonament_id, created_at, updated_at) VALUES (?, 'x@example.com', 'inne', 'completed', 'basic', ?, ?, ?)");
    for (let i = 0; i < 98; i++) wstaw.run(`stara-${i}`, aid, teraz, teraz);
    db.surowa.prepare("DELETE FROM poczta_dziennik").run();
    expect((await wywolaj("/abonament/analiza", zCookie(cookie, dane), db)).status).toBe(200);
    expect(rodzajePoczty(db)).toEqual([]);
    expect((await wywolaj("/abonament/analiza", zCookie(cookie, dane), db)).status).toBe(200);
    expect(rodzajePoczty(db)).toEqual(["alert-operatora"]);
    expect((await wywolaj("/abonament/analiza", zCookie(cookie, dane), db)).status).toBe(200);
    expect(rodzajePoczty(db)).toEqual(["alert-operatora"]);
  });

  it("zła kategoria, za krótki opis i nieaktywny abonament są odrzucane", async () => {
    const { db, cookie } = await abonent();
    atrapaFetch();
    expect((await wywolaj("/abonament/analiza", zCookie(cookie, { ...dane, kategoria: "zla" }), db)).status).toBe(400);
    expect((await wywolaj("/abonament/analiza", zCookie(cookie, { kategoria: "windykacja", opis: "krótko" }), db)).status).toBe(400);
    db.surowa.prepare("UPDATE abonamenty SET status = 'zakonczony'").run();
    const odp = await wywolaj("/abonament/analiza", zCookie(cookie, dane), db);
    expect(odp.status).toBe(403);
    expect((await odp.json() as { kod: string }).kod).toBe("abonament_nieaktywny");
  });

  it("rezygnacja nie odbiera dostępu do końca opłaconego okresu, po jego upływie (z dobą zapasu) tak", async () => {
    const { db, cookie } = await abonent();
    atrapaFetch();
    db.surowa.prepare("UPDATE abonamenty SET status = 'rezygnacja', oplacony_do = ?").run(Date.now() + 5 * 86400_000);
    expect((await wywolaj("/abonament/analiza", zCookie(cookie, dane), db)).status).toBe(200);
    db.surowa.prepare("UPDATE abonamenty SET oplacony_do = ?").run(Date.now() - 2 * 86400_000);
    expect((await wywolaj("/abonament/analiza", zCookie(cookie, dane), db)).status).toBe(403);
  });

  it("klucz API: tworzony raz (jawna wartość tylko w odpowiedzi), w bazie sam skrót, działa jako Bearer, po unieważnieniu 401", async () => {
    const { db, cookie } = await abonent();
    atrapaFetch();
    const nowy = await (await wywolaj("/abonament/klucz", zCookie(cookie, { nazwa: "integracja" }), db)).json() as { id: string; klucz: string; prefiks: string };
    expect(nowy.klucz).toMatch(WZORZEC_KLUCZA_API);
    expect(JSON.stringify(wiersze(db, "SELECT * FROM abonamenty_klucze"))).not.toContain(nowy.klucz);
    const bearer = { Authorization: `Bearer ${nowy.klucz}`, "Content-Type": "application/json" };

    const limity = await (await wywolaj("/v1/limity", { headers: bearer }, db)).json();
    expect(limity).toMatchObject({ produkt: "Starter", limit: 50, uzyte: 0 });
    const utworzona = await wywolaj("/v1/analizy", { method: "POST", headers: bearer, body: JSON.stringify(dane) }, db);
    expect(utworzona.status).toBe(200);
    const { caseId } = await utworzona.json() as { caseId: string };
    expect(await (await wywolaj(`/v1/analizy/${caseId}`, { headers: bearer }, db)).json()).toMatchObject({ caseId, status: "analyzing" });
    expect((await (await wywolaj("/v1/analizy", { headers: bearer }, db)).json() as { analizy: unknown[] }).analizy).toHaveLength(1);

    const lista = await (await wywolaj("/abonament", zCookie(cookie), db)).json() as { abonament: { klucze: Array<{ prefiks: string; uzyto_at: number | null }> } };
    expect(lista.abonament.klucze[0].prefiks).toBe(nowy.prefiks);
    expect(lista.abonament.klucze[0].uzyto_at).not.toBeNull();

    expect((await wywolaj("/abonament/klucz/uniewaznij", zCookie(cookie, { id: nowy.id }), db)).status).toBe(200);
    expect((await wywolaj("/v1/limity", { headers: bearer }, db)).status).toBe(401);
  });

  it("wynik analizy: widoczny tylko dla abonamentu, który ją założył; klucz spoza wzorca i obcy są odrzucane", async () => {
    const { db, cookie } = await abonent();
    atrapaFetch();
    const { caseId } = await (await wywolaj("/abonament/analiza", zCookie(cookie, dane), db)).json() as { caseId: string };
    db.surowa.prepare("UPDATE cases SET status = 'completed', result = ? WHERE id = ?")
      .run(JSON.stringify({ findings: [], _meta: { model: "tajne", generatedAt: "2026-10-08" } }), caseId);
    const wynik = await (await wywolaj(`/abonament/analizy/${caseId}`, zCookie(cookie), db)).json() as { status: string; result: { _meta: Record<string, unknown> } };
    expect(wynik.status).toBe("completed");
    expect(wynik.result._meta).toEqual({ generatedAt: "2026-10-08" });
    const obcy = { Authorization: "Bearer ek_live_" + "a".repeat(40) };
    expect((await wywolaj("/v1/limity", { headers: obcy }, db)).status).toBe(401);
    expect((await wywolaj("/v1/limity", { headers: { Authorization: "Bearer cokolwiek" } }, db)).status).toBe(401);
    expect((await wywolaj(`/abonament/analizy/${caseId}`, {}, db)).status).toBe(401);
  });

  it("Pakiet rodzinny nie obejmuje API: klucza nie da się utworzyć", async () => {
    const { db, cookie } = await abonent("pakiet-rodzinny", 2_900);
    const odp = await wywolaj("/abonament/klucz", zCookie(cookie, {}), db);
    expect(odp.status).toBe(403);
    expect((await odp.json() as { kod: string }).kod).toBe("bez_api");
  });

  it("limit pięciu aktywnych kluczy", async () => {
    const { db, cookie } = await abonent();
    for (let i = 0; i < 5; i++) expect((await wywolaj("/abonament/klucz", zCookie(cookie, {}), db)).status).toBe(200);
    expect((await wywolaj("/abonament/klucz", zCookie(cookie, {}), db)).status).toBe(409);
  });

  it("rezygnacja i dane subskrypcji tylko z sesją i sekretem Workera; zapis raz, z datą końca okresu", async () => {
    const { db, cookie } = await abonent();
    atrapaFetch();
    const sekret = { "X-Worker-Secret": SEKRET_WORKERA };
    expect((await wywolaj("/internal/abonament/stripe", zCookie(cookie), db)).status).toBe(401);
    expect((await wywolaj("/internal/abonament/stripe", { headers: sekret }, db)).status).toBe(401);
    expect(await (await wywolaj("/internal/abonament/stripe", { headers: { ...sekret, Cookie: cookie } }, db)).json()).toMatchObject({ ok: true, subskrypcja: "sub_1" });

    const koniec = Math.floor(Date.now() / 1000) + 10 * 86400;
    const zadanie = { method: "POST", headers: { ...sekret, Cookie: cookie }, body: JSON.stringify({ koniecOkresu: koniec }) };
    expect(await (await wywolaj("/abonament/rezygnacja", zadanie, db)).json()).toEqual({ ok: true, zapisano: true });
    expect(await (await wywolaj("/abonament/rezygnacja", zadanie, db)).json()).toEqual({ ok: true, zapisano: false });
    expect(wiersz(db, "SELECT status, oplacony_do FROM abonamenty")).toMatchObject({ status: "rezygnacja", oplacony_do: koniec * 1000 });
    expect(rodzajePoczty(db).filter((r) => r === "abonament-rezygnacja")).toHaveLength(1);
  });

  it("panel: analiza z abonamentu na liście spraw użytkownika jest oznaczona jako opłacona", async () => {
    const { db, cookie } = await abonent();
    atrapaFetch();
    await wywolaj("/abonament/analiza", zCookie(cookie, dane), db);
    const lista = await (await wywolaj("/users/me/cases", zCookie(cookie), db)).json() as { cases: Array<{ oplacona: boolean }> };
    expect(lista.cases).toHaveLength(1);
    expect(lista.cases[0].oplacona).toBe(true);
  });
});

describe("Obsługa: wykaz i zmiana stanu zamówień", () => {
  it("wymaga sekretu; zmienia stan obsługi tylko dla zamówień z czynnościami ręcznymi", async () => {
    const db = bazaD1();
    const { tresc } = await zamow(db, "lexarena-live", "ola@example.com");
    atrapaFetch();
    await webhook(sesja(tresc.zamowienieId as string, "lexarena-live", { subscription: null, amount_total: 149_900, currency: "pln" }), db);
    const sekret = { "X-Worker-Secret": SEKRET_WORKERA };
    expect((await wywolaj("/internal/produkty", {}, db)).status).toBe(401);
    const wykaz = await (await wywolaj("/internal/produkty?obsluga=nowe", { headers: sekret }, db)).json() as { zamowienia: Array<{ id: string; produkt_id: string }> };
    expect(wykaz.zamowienia.map((z) => z.produkt_id)).toEqual(["lexarena-live"]);
    const sciezka = `/internal/produkty/${tresc.zamowienieId}/obsluga`;
    expect((await wywolaj(sciezka, { method: "POST", headers: sekret, body: JSON.stringify({ akcja: "nieznana" }) }, db)).status).toBe(400);
    expect((await wywolaj(sciezka, { method: "POST", headers: sekret, body: JSON.stringify({ akcja: "zrealizowane" }) }, db)).status).toBe(200);
    expect(wiersz<{ obsluga_status: string }>(db, "SELECT obsluga_status FROM zamowienia_produktow").obsluga_status).toBe("zrealizowane");
    const solo = await zamow(db, "lexarena-solo", "ola@example.com");
    expect((await wywolaj(`/internal/produkty/${solo.tresc.zamowienieId}/obsluga`, { method: "POST", headers: sekret, body: JSON.stringify({ akcja: "zrealizowane" }) }, db)).status).toBe(404);
  });
});
