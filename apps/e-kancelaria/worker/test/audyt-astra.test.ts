// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Regresje poprawek po audycie zewnętrznym z 08.10.2026 (ustalenia ARCH, SEC, API, PŁ, DANE i PERF dotyczące Workera).
 * Każdy test odtwarza scenariusz z audytu i wymaga zachowania po naprawie.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { CRON_CO_15_MIN } from "../src/lib/harmonogram";
import { signJwt } from "../src/lib/auth";
import { dozwoloneDodatki, kwotaZamowienia } from "../src/lib/oferta";
import { uruchomRetencje } from "../src/lib/retencja";
import { pakietBazowy } from "../src/routes/zamowienia";
import { mockFetch, bazaD1, dodajSprawe, kontekst, SEKRET_WORKERA, srodowisko, type BazaTestowa, type Wywolanie } from "./mocks";
import { brutto, ciasteczko, post, rodzajePoczty, sesja, ustawCene, webhook, wiersz, wiersze, wywolaj, zamow, zdarzenie } from "./sprzedaz";

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const WYNIK = { findings: [{ number: "1", legalBasis: "art. 505 KPC", description: "Termin na sprzeciw" }], action: { title: "Wnieś sprzeciw", description: "W 14 dni" }, layers: [], rulings: [] };
const JWT = "0".repeat(64);
let ip = 0;

async function oddzwon(db: BazaTestowa, sprawa: string, ladunek: unknown) {
  const ctx = kontekst();
  const odp = await worker.fetch(new Request(`https://api.e-kancelaria.app/wynik-cli/${sprawa}`, {
    method: "POST",
    headers: { "X-Worker-Secret": SEKRET_WORKERA, "cf-connecting-ip": `192.0.2.${++ip % 250}`, "Content-Type": "application/json" },
    body: JSON.stringify(ladunek),
  }), srodowisko(db), ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
  return odp;
}

async function zegar(db: BazaTestowa, env = srodowisko(db)) {
  const ctx = kontekst();
  await worker.scheduled({ cron: CRON_CO_15_MIN, scheduledTime: Date.UTC(2026, 9, 8, 12, 0), noRetry() {} } as ScheduledController,
    env, ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
}

const stan = (db: BazaTestowa, id: string) =>
  wiersz<{ status: string; result: string | null; wynik_mail: string | null }>(db, "SELECT status, result, wynik_mail FROM cases WHERE id = ?", id);
const maile = (w: Wywolanie[]) => w.filter((x) => x.adres.startsWith("https://api.resend.com/"));
const zlecenia = (w: Wywolanie[]) => w.filter((x) => x.adres === "https://proxy.test/engine/zlec");

function dodajKonto(db: BazaTestowa, id: string, email: string) {
  db.surowa.prepare("INSERT INTO users (id, email, email_verified_at, terms_accepted_at, created_at) VALUES (?, ?, 1, 1, 1)").run(id, email);
}

// ─── API-01..04, API-07, ARCH-01: zakończenie analizy ───────────────────

describe("Oddzwonienie proxy: maszyna stanów i wyłączność zapisu", () => {
  it.each(["refunded", "error", "pending"])("udany wynik nie wznawia sprawy w stanie %s (API-01)", async (status) => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status, result: status === "error" ? JSON.stringify({ error: "x", powiadomienie: "wyslane" }) : null });
    const w = mockFetch();
    const odp = await oddzwon(db, id, { ok: true, wynik: WYNIK });
    expect(await odp.json()).toMatchObject({ ok: true, pominiete: status });
    expect(stan(db, id).status).toBe(status);
    expect(maile(w)).toHaveLength(0);
  });

  it("spóźniony wynik nie odtwarza treści sprawy zanonimizowanej po usunięciu konta (API-02)", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing", email: "usuniete-abcd1234@e-kancelaria.invalid", answers: "{}", access_token: null });
    const w = mockFetch();
    await oddzwon(db, id, { ok: true, wynik: WYNIK });
    expect(stan(db, id)).toMatchObject({ status: "analyzing", result: null });
    expect(maile(w)).toHaveLength(0);
  });

  it("dwa równoległe udane oddzwonienia: jeden zapis i jedna wiadomość (API-03)", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    const w = mockFetch();
    await Promise.all([oddzwon(db, id, { ok: true, wynik: WYNIK }), oddzwon(db, id, { ok: true, wynik: { ...WYNIK, action: { title: "Inny", description: "x" } } })]);
    expect(stan(db, id).status).toBe("completed");
    expect(maile(w).filter((m) => m.cialo.includes("wynik"))).toHaveLength(1);
  });

  it("ponowiona dostawa tego samego błędu próby liczy się raz i nie zleca kolejnych biegów (API-04)", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing", proba_cli: "proba-1" });
    const w = mockFetch();
    for (let i = 0; i < 3; i++) await oddzwon(db, id, { ok: false, kod: "przekroczony_czas", proba_id: "proba-1" });
    expect(wiersze(db, "SELECT ok, kod, proba_id FROM analizy_cli WHERE case_id = ?", id)).toEqual([{ ok: 0, kod: "przekroczony_czas", proba_id: "proba-1" }]);
    expect(zlecenia(w)).toHaveLength(1);
    expect(stan(db, id).status).toBe("analyzing");
  });

  it("błąd starszej próby nie zleca nowego biegu, gdy liczy się nowsza (API-03, API-04)", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing", proba_cli: "proba-nowa" });
    const w = mockFetch();
    expect(await (await oddzwon(db, id, { ok: false, kod: "blad_cli", proba_id: "proba-stara" })).json()).toMatchObject({ pominiete: "proba_nieaktualna" });
    expect(zlecenia(w)).toHaveLength(0);
  });

  it("zlecenie do proxy niesie identyfikator próby zapisany w sprawie", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "paid", stripe_session_id: "cs_1", platnosc: "oplacona" });
    const w = mockFetch();
    const ctx = kontekst();
    await worker.fetch(new Request(`https://api.e-kancelaria.app/analyze/${id}`, {
      method: "POST", headers: { "X-Worker-Secret": SEKRET_WORKERA, "cf-connecting-ip": "192.0.2.1" },
    }), srodowisko(db), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
    const zadanie = JSON.parse(zlecenia(w)[0].cialo) as { proba_id: string };
    expect(zadanie.proba_id).toBe(wiersz<{ proba_cli: string }>(db, "SELECT proba_cli FROM cases WHERE id = ?", id).proba_cli);
  });

  it.each([
    [{ findings: [] }, "brak_tresci"],
    [{ findings: "nie-lista", action: { title: "x" } }, "zly_typ_ustalen"],
    [{ findings: [{}], action: { title: " " } }, "brak_tresci"],
    [{ ...WYNIK, _meta: { pakiet: { braki: ["pismo", "mapa"] } } }, "niekompletny_zakres"],
    [{ ...WYNIK, _meta: { pakiet: { braki: [], drugi_przebieg: true }, drugi_przebieg: "przekroczony_czas" } }, "drugi_przebieg_nieudany"],
    [{ ...WYNIK, _meta: { pakiet: { braki: [] }, audyt_plugin: { ok: false } } }, "audyt_negatywny"],
  ])("wynik ok:true %j nie kończy sprawy (API-07, ARCH-01)", async (wynik, kod) => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    mockFetch();
    await oddzwon(db, id, { ok: true, wynik });
    expect(stan(db, id).status).toBe("analyzing");
    expect(wiersze(db, "SELECT ok, kod FROM analizy_cli WHERE case_id = ?", id)).toEqual([{ ok: 0, kod }]);
  });
});

// ─── API-06: ponawianie wiadomości ──────────────────────────────────────

describe("Wiadomości bez utraty po błędzie wysyłki (API-06)", () => {
  it("wiadomość „wynik gotowy” po 503 Resend czeka na ponowienie i wychodzi w cronie", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "analyzing" });
    let resendNiedostepny = true;
    vi.stubGlobal("fetch", vi.fn(async (wejscie: RequestInfo | URL) => {
      const adres = String(wejscie instanceof Request ? wejscie.url : wejscie);
      if (adres.startsWith("https://api.resend.com/")) {
        return resendNiedostepny ? new Response("busy", { status: 503 }) : new Response(JSON.stringify({ id: "re_1" }), { status: 200 });
      }
      return new Response("{}", { status: 200 });
    }));
    await oddzwon(db, id, { ok: true, wynik: WYNIK });
    expect(stan(db, id)).toMatchObject({ status: "completed", wynik_mail: "oczekuje" });
    resendNiedostepny = false;
    db.surowa.prepare("UPDATE cases SET updated_at = ? WHERE id = ?").run(Date.now() - 10 * 60 * 1000, id);
    await zegar(db);
    expect(stan(db, id).wynik_mail).toBe("wyslane");
  });

  it("przypomnienie o konsultacji po nieudanej wysyłce nie jest oznaczone jako wysłane", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "completed", plan: "konsultacja-ekspercka" });
    const dawno = Date.now() - 3 * 60 * 60 * 1000;
    db.surowa.prepare("INSERT INTO konsultacje (case_id, email, status, created_at, updated_at, powiadomiono_at) VALUES (?, 'k@example.com', 'oczekuje_na_potwierdzenie', ?, ?, ?)").run(id, dawno, dawno, dawno);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("busy", { status: 503 })));
    await zegar(db);
    expect(wiersz<{ przypomniano: number | null }>(db, "SELECT przypomniano FROM konsultacje").przypomniano).toBeNull();
  });
});

// ─── API-05, API-08, API-09: konsultacja ───────────────────────────────

describe("Konsultacja ekspercka: odtwarzanie i przejścia stanów", () => {
  it("opłacona konsultacja bez wpisu po przerwanym webhooku zostaje odtworzona w cronie (API-05)", async () => {
    const db = bazaD1();
    const dawno = Date.now() - 30 * 60 * 1000;
    const id = dodajSprawe(db, { status: "analyzing", plan: "konsultacja-ekspercka", stripe_session_id: "cs_k", platnosc: "oplacona", platnosc_at: dawno, created_at: dawno, updated_at: Date.now() });
    const w = mockFetch();
    await zegar(db);
    expect(wiersz<{ powiadomiono_at: number | null }>(db, "SELECT powiadomiono_at FROM konsultacje WHERE case_id = ?", id).powiadomiono_at).not.toBeNull();
    expect(maile(w)).toHaveLength(2);
    await zegar(db);
    expect(maile(w)).toHaveLength(2);
  });

  it("propozycja terminu przed potwierdzeniem eksperta nie wyłącza przypomnienia (API-08)", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "completed", plan: "konsultacja-ekspercka" });
    const dawno = Date.now() - 3 * 60 * 60 * 1000;
    db.surowa.prepare("INSERT INTO konsultacje (case_id, email, status, created_at, updated_at, powiadomiono_at) VALUES (?, 'k@example.com', 'termin_zaproponowany', ?, ?, ?)").run(id, dawno, dawno, dawno);
    const w = mockFetch();
    await zegar(db);
    expect(maile(w).some((m) => m.cialo.includes("PRZYPOMNIENIE"))).toBe(true);
  });

  it("forma pisemna nie wymaga terminu, telefon i wideo nadal tak (KONW-6)", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "completed", plan: "konsultacja-ekspercka" });
    db.surowa.prepare("INSERT INTO konsultacje (case_id, email, status, created_at, updated_at) VALUES (?, 'k@example.com', 'potwierdzona', 1, 1)").run(id);
    const w = mockFetch();
    const termin = (cialo: unknown) => wywolaj(`/konsultacje/${id}/termin`, { method: "POST", body: JSON.stringify({ token: "token-dostepu", ...(cialo as object) }), headers: { "Content-Type": "application/json" } }, db);
    expect((await termin({ forma: "wideo", terminy: [] })).status).toBe(400);
    expect((await termin({ forma: "pisemna", terminy: [] })).status).toBe(200);
    expect(wiersz<{ status: string; forma: string }>(db, "SELECT status, forma FROM konsultacje").forma).toBe("pisemna");
    expect(maile(w).some((m) => m.cialo.includes("bez terminu"))).toBe(true);
  });

  async function decyzja(db: BazaTestowa, id: string, cialo: unknown, sciezka = `/internal/konsultacje/${id}`) {
    return wywolaj(sciezka, { method: "POST", body: JSON.stringify(cialo), headers: { "X-Worker-Secret": SEKRET_WORKERA, "Content-Type": "application/json" } }, db);
  }

  it("ustalenie terminu nie otwiera konsultacji zakończonej i nie przyjmuje terminu z przeszłości (API-09)", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "completed", plan: "konsultacja-ekspercka" });
    db.surowa.prepare("INSERT INTO konsultacje (case_id, email, status, created_at, updated_at) VALUES (?, 'k@example.com', 'zakonczona', 1, 1)").run(id);
    mockFetch();
    expect((await decyzja(db, id, { akcja: "ustal_termin", termin: "2020-01-01T10:00:00Z" })).status).toBe(400);
    expect((await decyzja(db, id, { akcja: "ustal_termin", termin: new Date(Date.now() + 86_400_000).toISOString() })).status).toBe(409);
    expect(wiersz<{ status: string }>(db, "SELECT status FROM konsultacje").status).toBe("zakonczona");
  });

  it("obsługa zamówienia: zrealizowane nie wraca do pracy bez jawnego „wznow” (API-09)", async () => {
    const db = bazaD1();
    db.surowa.prepare(`INSERT INTO zamowienia_produktow (id, produkt_id, rodzaj, email, kwota_gr, cena_bazowa_gr, waluta, status, access_token, obsluga_status, created_at, updated_at)
      VALUES ('z1', 'analiza-vip', 'jednorazowy', 'v@example.com', 100000, 100000, 'pln', 'oplacone', 't', 'zrealizowane', 1, 1)`).run();
    expect((await decyzja(db, "z1", { akcja: "w_realizacji" }, "/internal/produkty/z1/obsluga")).status).toBe(409);
    expect((await decyzja(db, "z1", { akcja: "wznow" }, "/internal/produkty/z1/obsluga")).status).toBe(200);
    expect(wiersz<{ obsluga_status: string }>(db, "SELECT obsluga_status FROM zamowienia_produktow").obsluga_status).toBe("w_realizacji");
  });
});

// ─── API-10, PŁ-10: dokupienia ─────────────────────────────────────────

describe("Dokupienia: kontekst rodzica i opłacone dodatki", () => {
  it("rozbudowa bez wyniku sprawy macierzystej kończy się jawnym błędem zamiast analizy w próżni (API-10)", async () => {
    const db = bazaD1();
    const rodzic = dodajSprawe(db, { status: "completed", result: null });
    const id = dodajSprawe(db, { status: "paid", plan: "rozbudowa-analizy", parent_case_id: rodzic, stripe_session_id: "cs_r", platnosc: "oplacona" });
    const w = mockFetch();
    const ctx = kontekst();
    await worker.fetch(new Request(`https://api.e-kancelaria.app/analyze/${id}`, {
      method: "POST", headers: { "X-Worker-Secret": SEKRET_WORKERA, "cf-connecting-ip": "192.0.2.2" },
    }), srodowisko(db), ctx as unknown as ExecutionContext);
    await ctx.dokoncz();
    expect(stan(db, id).status).toBe("error");
    expect(zlecenia(w)).toHaveLength(0);
  });

  it("nieopłacony dodatek dokupiony nie liczy się jako kupiony (PŁ-10)", async () => {
    const db = bazaD1();
    const rodzic = dodajSprawe(db, { status: "completed", plan: "standard", result: JSON.stringify(WYNIK) });
    dodajSprawe(db, { status: "pending", plan: "lex-boost-plus", parent_case_id: rodzic, stripe_session_id: "cs_n", platnosc: "nieudana" });
    const sprawa = wiersz(db, "SELECT * FROM cases WHERE id = ?", rodzic) as Parameters<typeof pakietBazowy>[1];
    expect((await pakietBazowy(srodowisko(db), sprawa)).dodatki).toEqual([]);
  });
});

// ─── ARCH-02 ────────────────────────────────────────────────────────────

describe("Lex Boost i Lex Boost+ razem (ARCH-02)", () => {
  it("para dodatków to sam Lex Boost+ w zakresie i w cenie (ta sama reguła co cennik witryny)", () => {
    expect(kwotaZamowienia("standard", ["lex-boost", "lex-boost-plus"])).toBe((299 + 199) * 100);
    expect(kwotaZamowienia("pro", ["lex-boost-plus", "lex-boost"])).toBe(kwotaZamowienia("pro", ["lex-boost-plus"]));
    expect(dozwoloneDodatki("standard", ["lex-boost", "lex-boost-plus"])).toEqual(["lex-boost-plus"]);
  });

  it("opłacona sesja z oboma dodatkami nie uruchamia analizy, obsługa dostaje alert kwoty", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", plan: "standard" });
    const w = mockFetch();
    await webhook(zdarzenie("checkout.session.completed", {
      id: "cs_oba", payment_status: "paid", amount_total: 59_700, currency: "pln",
      metadata: { caseId: id, planId: "standard", addons: "lex-boost,lex-boost-plus" },
    }), db);
    expect(stan(db, id).status).toBe("pending");
    expect(zlecenia(w)).toHaveLength(0);
    expect(rodzajePoczty(db)).toContain("alert-operatora");
  });
});

describe("Wstrzymane anulowanie subskrypcji przez witrynę (PŁ-06)", () => {
  it("zdarzenie witryny daje alert obsługi i nie zmienia abonamentu", async () => {
    const db = bazaD1();
    ustawCene(db, "pakiet-rodzinny", 4_900, "eur");
    const { tresc } = await zamow(db, "pakiet-rodzinny", "w@example.com", { firma: "Kancelaria" });
    mockFetch();
    await webhook(sesja(tresc.zamowienieId as string, "pakiet-rodzinny", { subscription: "sub_w" }), db);
    db.surowa.prepare("DELETE FROM poczta_dziennik").run();
    const odp = await webhook({ id: "ekancelaria.anulowanie_wstrzymane:evt_x", type: "ekancelaria.anulowanie_wstrzymane",
      data: { object: { subskrypcja: "sub_w", obciazenie: "ch_x", zdarzenie: "evt_x" } } }, db);
    expect(odp.status).toBe(200);
    expect(wiersz<{ status: string }>(db, "SELECT status FROM abonamenty").status).toBe("aktywny");
    expect(rodzajePoczty(db)).toEqual(["alert-operatora"]);
  });
});

// ─── SEC-01, SEC-03, SEC-05 ─────────────────────────────────────────────

describe("Bezpieczeństwo tras przeglądarki", () => {
  it("zmiana stanu z obcej subdomeny jest odrzucana przed operacją (SEC-01)", async () => {
    const db = bazaD1();
    dodajKonto(db, "u1", "klient@example.com");
    const jwt = await signJwt({ sub: "u1", email: "klient@example.com" }, JWT);
    mockFetch();
    const odp = await wywolaj("/users/me/usun", {
      method: "POST", body: "{}", headers: { Cookie: `ek_session=${jwt}`, Origin: "https://zly.e-kancelaria.app", "Content-Type": "application/json" },
    }, db);
    expect(odp.status).toBe(403);
    expect(wiersz<{ email: string }>(db, "SELECT email FROM users WHERE id = 'u1'").email).toBe("klient@example.com");
  });

  it("odsyłacz logowania otwarty GET pokazuje potwierdzenie i nie loguje; POST loguje raz (SEC-03)", async () => {
    const db = bazaD1();
    dodajKonto(db, "u2", "jan@example.com");
    mockFetch();
    await post("/auth/request-link", { email: "jan@example.com", purpose: "login" }, db);
    const mail = wiersz<{ token_hash: string }>(db, "SELECT token_hash FROM magic_links");
    expect(mail.token_hash).toBeTruthy();
    // Token jawny znamy tylko z treści wiadomości: podmieniamy skrót na skrót znanego tokenu.
    const { sha256Hex } = await import("../src/lib/auth");
    db.surowa.prepare("UPDATE magic_links SET token_hash = ?").run(await sha256Hex("token-testowy"));

    const ekran = await wywolaj("/auth/verify?token=token-testowy&purpose=login", {}, db);
    expect(ekran.status).toBe(200);
    expect(ekran.headers.get("Set-Cookie")).toBeNull();
    expect(await ekran.text()).toContain("j***@example.com");
    expect(wiersz<{ used_at: number | null }>(db, "SELECT used_at FROM magic_links").used_at).toBeNull();

    const obce = await wywolaj("/auth/verify", { method: "POST", body: "token=token-testowy", headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: "https://atak.example" } }, db);
    expect(obce.status).toBe(403);

    const logowanie = await wywolaj("/auth/verify", { method: "POST", body: "token=token-testowy", headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: "https://api.e-kancelaria.app" } }, db);
    expect(logowanie.status).toBe(303);
    expect(logowanie.headers.get("Set-Cookie")).toContain("ek_session=");
    const ponownie = await wywolaj("/auth/verify?token=token-testowy", {}, db);
    expect(ponownie.headers.get("Location")).toContain("blad=uzyty");
  });

  it("dane PDF raportu LexArena po wygaśnięciu dostępu są niedostępne (SEC-05)", async () => {
    const db = bazaD1();
    db.surowa.prepare(`INSERT INTO zamowienia_produktow (id, produkt_id, rodzaj, email, kwota_gr, cena_bazowa_gr, waluta, status, access_token, created_at, updated_at)
      VALUES ('z2', 'lexarena-solo', 'jednorazowy', 'o@example.com', 79900, 79900, 'pln', 'oplacone', 'tok', 1, 1)`).run();
    db.surowa.prepare("INSERT INTO lexarena_dostepy (id, zamowienie_id, email, pakiet, sesji_limit, rund_limit, dostep_do, created_at) VALUES ('d1', 'z2', 'o@example.com', 'lexarena-solo', 1, 20, ?, 1)").run(Date.now() - 1000);
    db.surowa.prepare("INSERT INTO lexarena_sesje (id, dostep_id, kategoria, brief, raport, created_at, updated_at) VALUES ('s1', 'd1', 'windykacja', 'b', ?, 1, 1)").run(JSON.stringify({ ocena: { scoring: 50 }, skrypt: { pytania: [] } }));
    const odp = await wywolaj("/internal/lexarena/raport/s1?token=tok", { headers: { "X-Worker-Secret": SEKRET_WORKERA } }, db);
    expect(odp.status).toBe(403);
  });

  it("odpowiedzi z danymi konta nie są składowane w pamięciach pośrednich (uwaga P3)", async () => {
    const db = bazaD1();
    dodajKonto(db, "u3", "a@example.com");
    const jwt = await signJwt({ sub: "u3", email: "a@example.com" }, JWT);
    const odp = await wywolaj("/users/me", { headers: { Cookie: `ek_session=${jwt}` } }, db);
    expect(odp.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("strona zamówienia może odpytywać stan co 3 s przez minutę bez blokady limitem", async () => {
    const db = bazaD1();
    const kody: number[] = [];
    for (let i = 0; i < 21; i++) {
      const ctx = kontekst();
      const odp = await worker.fetch(new Request("https://api.e-kancelaria.app/produkty/zamowienie/brak?token=x", {
        headers: { "cf-connecting-ip": "198.51.100.230" },
      }), srodowisko(db), ctx as unknown as ExecutionContext);
      kody.push(odp.status);
    }
    expect(kody.every((k) => k === 404)).toBe(true);
  });
});

// ─── PŁ-01..PŁ-09 ───────────────────────────────────────────────────────

describe("Płatności: próby, realizacja i zwroty", () => {
  it("druga opłacona sesja abonamentu trafia do rejestru nadmiarowych, a jej subskrypcja do anulowania (PŁ-01)", async () => {
    const db = bazaD1();
    ustawCene(db, "pakiet-rodzinny", 4_900, "eur");
    const { tresc } = await zamow(db, "pakiet-rodzinny", "k@example.com", { firma: "Kancelaria" });
    mockFetch();
    await webhook(sesja(tresc.zamowienieId as string, "pakiet-rodzinny", { id: "cs_pierwsza", subscription: "sub_a" }), db);
    const odp = await webhook(sesja(tresc.zamowienieId as string, "pakiet-rodzinny", { id: "cs_druga", subscription: "sub_b", payment_intent: "pi_b" }), db);
    expect(await odp.json()).toMatchObject({ pominiete: true, anulujSubskrypcje: "sub_b" });
    expect(wiersz(db, "SELECT sesja_id, subscription_id, stan FROM platnosci_nadmiarowe")).toEqual({ sesja_id: "cs_druga", subscription_id: "sub_b", stan: "do_zwrotu" });
  });

  it("błąd bazy w trakcie realizacji: ponowiona dostawa webhooka dokańcza dostęp (PŁ-02)", async () => {
    const db = bazaD1();
    const { tresc } = await zamow(db, "lexarena-solo", "ola@example.com");
    mockFetch();
    const prepare = db.prepare;
    let awaria = true;
    db.prepare = (sql: string) => {
      if (awaria && sql.includes("INSERT INTO users")) { awaria = false; throw new Error("D1_ERROR: chwilowa awaria"); }
      return prepare(sql);
    };
    const zdarz = sesja(tresc.zamowienieId as string, "lexarena-solo", { subscription: null, amount_total: brutto(79_900), currency: "pln", payment_intent: "pi_l" });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await webhook(zdarz, db)).status).toBe(500);
    expect(wiersze(db, "SELECT id FROM lexarena_dostepy")).toHaveLength(0);
    expect((await webhook(zdarz, db)).status).toBe(200);
    expect(wiersze(db, "SELECT id FROM lexarena_dostepy")).toHaveLength(1);
    expect(wiersz<{ realizacja_at: number | null }>(db, "SELECT realizacja_at FROM zamowienia_produktow").realizacja_at).not.toBeNull();
  });

  it("nieudana płatność odroczona zwalnia sprawę dla nowej, opłaconej sesji (PŁ-03)", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", plan: "basic" });
    mockFetch();
    const meta = { caseId: id, planId: "basic" };
    await webhook(zdarzenie("checkout.session.completed", { id: "cs_stara", payment_status: "unpaid", amount_total: 18_327, currency: "pln", metadata: meta }), db);
    await webhook(zdarzenie("checkout.session.async_payment_failed", { id: "cs_stara", metadata: meta }), db);
    await webhook(zdarzenie("checkout.session.completed", { id: "cs_nowa", payment_status: "paid", payment_intent: "pi_n", amount_total: 18_327, currency: "pln", metadata: meta }), db);
    expect(wiersz(db, "SELECT stripe_session_id, platnosc FROM cases WHERE id = ?", id)).toEqual({ stripe_session_id: "cs_nowa", platnosc: "oplacona" });
    // Spóźnione completed starej sesji nie przypina jej z powrotem.
    await webhook(zdarzenie("checkout.session.completed", { id: "cs_stara", payment_status: "unpaid", amount_total: 18_327, currency: "pln", metadata: meta }), db);
    expect(wiersz<{ stripe_session_id: string }>(db, "SELECT stripe_session_id FROM cases WHERE id = ?", id).stripe_session_id).toBe("cs_nowa");
  });

  it("subskrypcja unpaid i zaległość po terminie płatności (bez karencji) odbierają dostęp do nowych analiz (PŁ-04)", async () => {
    const db = bazaD1();
    ustawCene(db, "pakiet-rodzinny", 4_900, "eur");
    const { tresc } = await zamow(db, "pakiet-rodzinny", "k2@example.com", { firma: "Kancelaria" });
    mockFetch();
    await webhook(sesja(tresc.zamowienieId as string, "pakiet-rodzinny", { subscription: "sub_u" }), db);
    const { cookie } = await ciasteczko(db, "k2@example.com");
    const analiza = () => wywolaj("/abonament/analiza", { method: "POST", body: JSON.stringify({ kategoria: "windykacja", opis: "Dłużnik nie płaci faktury od trzech miesięcy." }), headers: { Cookie: cookie, "Content-Type": "application/json" } }, db);
    db.surowa.prepare("UPDATE abonamenty SET status = 'zalegly', oplacony_do = ?").run(Date.now() - 100 * 86_400_000);
    expect((await analiza()).status).toBe(403);
    await webhook(zdarzenie("customer.subscription.updated", { id: "sub_u", status: "unpaid", cancel_at_period_end: false }), db);
    expect(wiersz<{ status: string }>(db, "SELECT status FROM abonamenty").status).toBe("wstrzymany");
    db.surowa.prepare("UPDATE abonamenty SET oplacony_do = ?").run(Date.now() + 86_400_000);
    expect((await analiza()).status).toBe(403);
    await webhook(zdarzenie("invoice.paid", { id: "in_u", subscription: "sub_u", amount_paid: 4_900 }), db);
    expect(wiersz<{ status: string }>(db, "SELECT status FROM abonamenty").status).toBe("aktywny");
  });

  it("rabat early-access dostaje tylko pierwsze zamówienie adresu (PŁ-05)", async () => {
    const db = bazaD1();
    db.surowa.prepare("INSERT INTO lexarena_lista (email, created_at) VALUES ('lista@example.com', 1)").run();
    mockFetch();
    const pierwsze = await zamow(db, "lexarena-solo", "lista@example.com");
    const drugie = await zamow(db, "lexarena-solo", "lista@example.com");
    expect(pierwsze.tresc).toMatchObject({ kwotaGr: brutto(47_900), rabat: "early-access" });
    expect(drugie.tresc).toMatchObject({ kwotaGr: brutto(79_900), rabat: null });
  });

  it("pełny zwrot analizy VIP rozlicza też zamówienie i anuluje zadanie obsługi (PŁ-07)", async () => {
    const db = bazaD1();
    mockFetch();
    const { tresc } = await zamow(db, "analiza-vip", "vip@example.com", { kategoria: "windykacja", opis: "Opis sprawy VIP na co najmniej czterdzieści znaków, z faktami." });
    await webhook(sesja(tresc.zamowienieId as string, "analiza-vip", { subscription: null, amount_total: brutto(100_000), currency: "pln", payment_intent: "pi_vip" }), db);
    await webhook(zdarzenie("charge.refunded", { id: "ch_v", payment_intent: "pi_vip", amount: brutto(100_000), amount_refunded: brutto(100_000), refunded: true }), db);
    expect(wiersz(db, "SELECT status, platnosc, obsluga_status FROM zamowienia_produktow")).toEqual({ status: "zwrocone", platnosc: "zwrocona", obsluga_status: "anulowane" });
    expect(wiersz<{ platnosc: string }>(db, "SELECT platnosc FROM cases").platnosc).toBe("zwrocona");
  });

  it("spóźnione zdarzenie częściowego zwrotu nie cofa pełnego (PŁ-08)", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "completed", stripe_session_id: "cs_z", stripe_payment_intent: "pi_z", platnosc: "oplacona" });
    mockFetch();
    await webhook(zdarzenie("charge.refunded", { id: "ch_1", payment_intent: "pi_z", amount: 14_900, amount_refunded: 14_900, refunded: true }), db);
    await webhook(zdarzenie("charge.refunded", { id: "ch_1", payment_intent: "pi_z", amount: 14_900, amount_refunded: 5_000, refunded: false }), db);
    expect(wiersz<{ platnosc: string }>(db, "SELECT platnosc FROM cases WHERE id = ?", id).platnosc).toBe("zwrocona");
  });

  it("zwrot zdublowanej płatności nie unieważnia płatności finansującej sprawę (PŁ-09)", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", plan: "basic" });
    mockFetch();
    const meta = { caseId: id, planId: "basic" };
    await webhook(zdarzenie("checkout.session.completed", { id: "cs_a", payment_status: "paid", payment_intent: "pi_main", amount_total: 18_327, currency: "pln", metadata: meta }), db);
    await webhook(zdarzenie("checkout.session.completed", { id: "cs_b", payment_status: "paid", payment_intent: "pi_dup", amount_total: 18_327, currency: "pln", metadata: meta }), db);
    await webhook(zdarzenie("charge.refunded", { id: "ch_d", payment_intent: "pi_dup", amount: 18_327, amount_refunded: 18_327, refunded: true, metadata: meta }), db);
    expect(wiersz(db, "SELECT stripe_payment_intent, platnosc FROM cases WHERE id = ?", id)).toEqual({ stripe_payment_intent: "pi_main", platnosc: "oplacona" });
    expect(wiersz<{ stan: string }>(db, "SELECT stan FROM platnosci_nadmiarowe WHERE payment_intent = 'pi_dup'").stan).toBe("zwrocona");
  });
});

// ─── DANE-05-01, DANE-05-03, DANE-05-04 ─────────────────────────────────

describe("Dane osobowe: usunięcie konta, eksport i retencja", () => {
  const pusteR2 = { list: async () => ({ objects: [], truncated: false }), delete: async () => undefined, head: async () => null } as unknown as R2Bucket;

  it("usunięcie konta czyści konsultację i wyniki biegów engine (DANE-05-01)", async () => {
    const db = bazaD1();
    dodajKonto(db, "u5", "rodo@example.com");
    const id = dodajSprawe(db, { status: "completed", user_id: "u5", email: "rodo@example.com", result: JSON.stringify(WYNIK) });
    db.surowa.prepare("INSERT INTO konsultacje (case_id, email, kontakt, uwagi, terminy_klienta, created_at, updated_at) VALUES (?, 'rodo@example.com', '600100200', 'uwagi', '[]', 1, 1)").run(id);
    db.surowa.prepare("INSERT INTO analizy_cli (case_id, ok, wynik, created_at) VALUES (?, 1, '{\"findings\":[\"tajne\"]}', 1)").run(id);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
    const jwt = await signJwt({ sub: "u5", email: "rodo@example.com" }, JWT);
    const odp = await wywolaj("/users/me/usun", { method: "POST", body: "{}", headers: { Cookie: `ek_session=${jwt}`, "Content-Type": "application/json" } }, db, srodowisko(db, { FILES: pusteR2 }));
    expect(odp.status).toBe(200);
    expect(wiersz(db, "SELECT kontakt, uwagi, terminy_klienta FROM konsultacje")).toEqual({ kontakt: null, uwagi: null, terminy_klienta: null });
    expect(wiersz<{ email: string }>(db, "SELECT email FROM konsultacje").email).toMatch(/@e-kancelaria\.invalid$/);
    expect(wiersz<{ wynik: string | null }>(db, "SELECT wynik FROM analizy_cli").wynik).toBeNull();
  });

  it("eksport obejmuje sprawy złożone z adresu konta, konsultacje i wykaz dokumentów (DANE-05-04)", async () => {
    const db = bazaD1();
    dodajKonto(db, "u6", "eksport@example.com");
    const id = dodajSprawe(db, { email: "eksport@example.com", user_id: null });
    const klucz = `${id}/${"a".repeat(8)}-aaaa-aaaa-aaaa-${"0".repeat(12)}-umowa.pdf`;
    db.surowa.prepare("UPDATE cases SET file_keys = ? WHERE id = ?").run(JSON.stringify([klucz]), id);
    db.surowa.prepare("INSERT INTO konsultacje (case_id, email, uwagi, created_at, updated_at) VALUES (?, 'eksport@example.com', 'moje uwagi', 1, 1)").run(id);
    const r2 = { head: async () => ({ size: 1234, customMetadata: { nazwa: "umowa.pdf" }, httpMetadata: { contentType: "application/pdf" } }) } as unknown as R2Bucket;
    const jwt = await signJwt({ sub: "u6", email: "eksport@example.com" }, JWT);
    const dane = await (await wywolaj("/users/me/eksport", { headers: { Cookie: `ek_session=${jwt}` } }, db, srodowisko(db, { FILES: r2 }))).json() as {
      sprawy: Array<{ id: string; pliki: unknown[] }>; konsultacje: Array<{ uwagi: string }>;
    };
    expect(dane.sprawy.map((s) => s.id)).toEqual([id]);
    expect(dane.sprawy[0].pliki).toEqual([{ nazwa: "umowa.pdf", typ: "application/pdf", rozmiar: 1234 }]);
    expect(dane.konsultacje[0].uwagi).toBe("moje uwagi");
  });

  it("błąd usunięcia pliku R2 zostawia wiersz sprawy do ponowienia, zamiast osierocić dokument (DANE-05-03)", async () => {
    const db = bazaD1();
    const dzien = 86_400_000;
    const id = dodajSprawe(db, { status: "completed", result: "{}", created_at: Date.now() - 2200 * dzien, updated_at: Date.now() - 2200 * dzien });
    const r2 = {
      list: async () => ({ objects: [{ key: `${id}/plik.pdf` }], truncated: false }),
      delete: async () => { throw new Error("R2 niedostępny"); },
    } as unknown as R2Bucket;
    const raport = await uruchomRetencje(srodowisko(db, { FILES: r2 }), { tryb: "wykonaj" });
    expect(raport.kroki.tresc_spraw.blad).toBeTruthy();
    expect(wiersze(db, "SELECT id FROM cases")).toEqual([{ id }]);
  });
});
