/**
 * Tok płatności i powiadomień (audyt 19.10.2026): pola kontraktu dla kasy witryny, płatność do wyjaśnienia,
 * ponawianie potwierdzenia zamówienia, jedna sprawa na to samo dokupienie, adres wznowienia, pliki tekstowe,
 * statystyki wg stanu płatności.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { adresWznowienia } from "../src/routes/abandonment";
import { ponowPotwierdzeniaZamowien } from "../src/routes/webhook";
import { zawartoscZgodnaZTypem } from "../src/routes/cases";
import { mockFetch, bazaD1, dodajSprawe, kontekst, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";
import { post, rodzajePoczty, webhook, wiersz, wiersze, wywolaj, zdarzenie, ZGODY } from "./sprzedaz";

afterEach(() => vi.unstubAllGlobals());

const UUID_RODZICA = "00000000-0000-4000-8000-000000000001";
const sesjaKreatora = (caseId: string, kwota: number, id: string, planId = "basic") => zdarzenie("checkout.session.completed", {
  id, payment_status: "paid", payment_intent: `pi_${id}`, amount_total: kwota, currency: "pln",
  customer_email: "klient@example.com", metadata: { caseId, planId },
});

describe("kontrakt dla kasy witryny: platnosc i rodzic", () => {
  it("GET /cases/:id dla sprawy w toku zwraca pole platnosc", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", platnosc: "oczekuje" });
    const odp = await wywolaj(`/cases/${id}`, {}, db);
    expect(await odp.json()).toMatchObject({ status: "pending", platnosc: "oczekuje" });
    const bez = dodajSprawe(db, { status: "pending" });
    expect(await (await wywolaj(`/cases/${bez}`, {}, db)).json()).toMatchObject({ platnosc: null });
  });
});

describe("webhook: płatność niezgodna z cennikiem (ustalenie audytu z 19.10.2026: klient bez informacji przy niezgodnej kwocie lub planie)", () => {
  it("kwota niezgodna ustawia platnosc=do_wyjasnienia i wysyła jeden mail; powtórka nie wysyła drugiego; analiza nie rusza", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", plan: "basic" });
    const wywolania = mockFetch();
    const zdarz = sesjaKreatora(id, 100, "cs_zla_kwota");
    await webhook(zdarz, db);
    expect(wiersz(db, "SELECT platnosc, status FROM cases WHERE id = ?", id)).toEqual({ platnosc: "do_wyjasnienia", status: "pending" });
    expect(rodzajePoczty(db).filter((r) => r === "platnosc-do-wyjasnienia")).toHaveLength(1);
    const mail = wywolania.filter((w) => w.adres.startsWith("https://api.resend.com/"))
      .map((w) => JSON.parse(w.cialo) as { to: string | string[]; html: string })
      .find((m) => m.html.includes("ręcznej weryfikacji"))!;
    expect(mail.html).toContain("1 dnia roboczego");
    expect(mail.html).toContain("support@e-kancelaria.app");

    await webhook(zdarz, db);
    await webhook(sesjaKreatora(id, 100, "cs_zla_kwota"), db);
    expect(rodzajePoczty(db).filter((r) => r === "platnosc-do-wyjasnienia")).toHaveLength(1);
    expect(wywolania.filter((w) => w.adres.startsWith("https://proxy.test/"))).toHaveLength(0);
    expect(wiersz(db, "SELECT status FROM cases WHERE id = ?", id)).toEqual({ status: "pending" });
  });
});

describe("potwierdzenie zamówienia: ponawianie (ustalenie audytu z 19.10.2026: potwierdzenie zamówienia bez ponowienia przy błędzie wysyłki)", () => {
  function resend(dziala: { ok: boolean }) {
    const wywolania: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (wejscie: RequestInfo | URL, opcje?: RequestInit) => {
      const z = new Request(wejscie, opcje);
      wywolania.push(z.url);
      if (z.url.startsWith("https://api.resend.com/")) {
        return dziala.ok ? new Response(JSON.stringify({ id: "re_1" }), { status: 200 }) : new Response("błąd", { status: 500 });
      }
      if (z.url.startsWith("https://proxy.test/")) return new Response("{}", { status: 202 });
      if (z.url.startsWith("https://e-kancelaria.app/")) return new Response("{}", { status: 200 });
      throw new Error(`sieć: ${z.url}`);
    }));
    return wywolania;
  }
  const stan = (db: BazaTestowa, id: string) =>
    wiersz<{ potwierdzenie_mail: string | null; potwierdzenie_mail_proby: number }>(db, "SELECT potwierdzenie_mail, potwierdzenie_mail_proby FROM cases WHERE id = ?", id);
  const postarz = (db: BazaTestowa, id: string) =>
    db.surowa.prepare("UPDATE cases SET updated_at = ? WHERE id = ?").run(Date.now() - 10 * 60 * 1000, id);

  it("nieudana wysyłka zostawia oczekuje; cron po sukcesie ustawia wyslane", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", plan: "basic" });
    const dziala = { ok: false };
    resend(dziala);
    await webhook(sesjaKreatora(id, 18_327, "cs_ok"), db);
    expect(stan(db, id)).toEqual({ potwierdzenie_mail: "oczekuje", potwierdzenie_mail_proby: 1 });
    postarz(db, id);
    dziala.ok = true;
    expect(await ponowPotwierdzeniaZamowien(srodowisko(db))).toBe(1);
    expect(stan(db, id)).toEqual({ potwierdzenie_mail: "wyslane", potwierdzenie_mail_proby: 2 });
    expect(await ponowPotwierdzeniaZamowien(srodowisko(db))).toBe(0);
  });

  it("udana wysyłka od razu zapisuje wyslane", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", plan: "basic" });
    resend({ ok: true });
    await webhook(sesjaKreatora(id, 18_327, "cs_od_razu"), db);
    expect(stan(db, id).potwierdzenie_mail).toBe("wyslane");
  });

  it("po 5 nieudanych próbach: nieudane i alert operatora", async () => {
    const db = bazaD1();
    const id = dodajSprawe(db, { status: "pending", plan: "basic" });
    resend({ ok: false });
    await webhook(sesjaKreatora(id, 18_327, "cs_5"), db);
    for (let i = 0; i < 4; i++) {
      postarz(db, id);
      await ponowPotwierdzeniaZamowien(srodowisko(db));
    }
    expect(stan(db, id)).toEqual({ potwierdzenie_mail: "nieudane", potwierdzenie_mail_proby: 5 });
    expect(rodzajePoczty(db)).toContain("alert-operatora");
    postarz(db, id);
    await ponowPotwierdzeniaZamowien(srodowisko(db));
    expect(stan(db, id).potwierdzenie_mail_proby).toBe(5);
  });
});

describe("POST /dokupienie: jedna sprawa na to samo dokupienie (ustalenie audytu z 19.10.2026: dwie równoległe sprawy dokupienia tego samego dodatku)", () => {
  it("dwa wywołania zwracają ten sam caseId, w bazie jedna sprawa pending, opis jest aktualizowany", async () => {
    const db = bazaD1();
    const rodzic = dodajSprawe(db, {
      status: "completed", result: '{"streszczenie":"wynik"}', plan: "basic", access_token: "token-dostepu",
    });
    const cialo = (opis: string) => ({ rodzic, token: "token-dostepu", rodzaj: "rozbudowa-analizy", opis, zgody: ZGODY });
    const a = await (await post("/dokupienie", cialo("Pierwszy opis nowych okoliczności sprawy"), db)).json() as { caseId: string; accessToken: string };
    const b = await (await post("/dokupienie", cialo("Drugi, poprawiony opis nowych okoliczności"), db)).json() as { caseId: string; accessToken: string };
    expect(a.caseId).toBeTruthy();
    expect(b.caseId).toBe(a.caseId);
    expect(b.accessToken).toBe(a.accessToken);
    const dzieci = wiersze(db, "SELECT answers FROM cases WHERE parent_case_id = ? AND status = 'pending'", rodzic) as Array<{ answers: string }>;
    expect(dzieci).toHaveLength(1);
    expect(dzieci[0].answers).toContain("Drugi, poprawiony");
  });
});

describe("statystyki wg stanu płatności (ustalenie audytu z 19.10.2026: statystyki liczą opłacone po sesji Stripe, nie po stanie płatności)", () => {
  it("liczy oplacone, oczekujące, zwrócone i do wyjaśnienia z kolumny platnosc", async () => {
    const db = bazaD1();
    dodajSprawe(db, { platnosc: "oplacona", stripe_session_id: "cs_1" });
    dodajSprawe(db, { platnosc: "oplacona", stripe_session_id: "cs_2" });
    dodajSprawe(db, { platnosc: "oczekuje", stripe_session_id: "cs_3" });
    dodajSprawe(db, { platnosc: "zwrocona", stripe_session_id: "cs_4" });
    dodajSprawe(db, { platnosc: "zwrocona_czesciowo", stripe_session_id: "cs_5" });
    dodajSprawe(db, { platnosc: "do_wyjasnienia", stripe_session_id: "cs_6" });
    dodajSprawe(db, {});
    const ctx = kontekst();
    const odp = await worker.fetch(new Request("https://api.e-kancelaria.app/internal/statystyki", {
      headers: { "X-Worker-Secret": SEKRET_WORKERA, "cf-connecting-ip": "203.0.113.201" },
    }), srodowisko(db), ctx as unknown as ExecutionContext);
    expect(await odp.json()).toMatchObject({ spraw: 7, oplaconych: 2, oczekujacych: 1, zwroconych: 2, doWyjasnienia: 1, bezPlatnosci: 5 });
  });
});

describe("adres wznowienia kreatora (ustalenie audytu z 19.10.2026: link w mailu o porzuconym zgłoszeniu gubi podtyp i pakiet)", () => {
  it("niesie topic, podtyp i pakiet", () => {
    const url = adresWznowienia("https://e-kancelaria.app", { category: "windykacja", subtype: "nakaz-zaplaty", plan_id: "basic" });
    expect(url).toBe("https://e-kancelaria.app/zgloszenie?topic=windykacja&podtyp=nakaz-zaplaty&pakiet=basic");
    expect(adresWznowienia("https://e-kancelaria.app", { category: "windykacja" })).toBe("https://e-kancelaria.app/zgloszenie?topic=windykacja");
    expect(adresWznowienia("https://e-kancelaria.app", {})).toBe("https://e-kancelaria.app/zgloszenie");
  });
});

describe("pliki text/plain (ustalenie audytu z 19.10.2026: plik .txt z kreatora zawsze odrzucany przez Workera)", () => {
  const bajty = (t: string) => new TextEncoder().encode(t);
  it("przyjmuje UTF-8 z polskimi znakami, także urwany w środku znaku", () => {
    expect(zawartoscZgodnaZTypem("text/plain", bajty("Zażółć gęślą jaźń. Umowa najmu"))).toBe(true);
    expect(zawartoscZgodnaZTypem("text/plain", bajty("Zażółć gęślą jaźń").slice(0, -1))).toBe(true);
  });
  it("odrzuca bajt 0x00 i binarną zawartość", () => {
    expect(zawartoscZgodnaZTypem("text/plain", new Uint8Array([0x61, 0x00, 0x62]))).toBe(false);
    expect(zawartoscZgodnaZTypem("text/plain", new Uint8Array([0x25, 0x50, 0x44, 0x46, 0xff, 0xfe, 0xfd, 0xfc, 0xfb, 0x80, 0x81]))).toBe(false);
  });
  it("PDF i PNG bez zmian", () => {
    expect(zawartoscZgodnaZTypem("application/pdf", bajty("%PDF-1.7"))).toBe(true);
    expect(zawartoscZgodnaZTypem("image/png", bajty("%PDF-1.7"))).toBe(false);
  });
});
