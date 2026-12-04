// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { PRODUKTY } from "../src/lib/produkty";
import { normalizujOcene, normalizujSkrypt, podzielRunde, wytnijObiektJson } from "../src/routes/lexarena";
import { mockFetch, bazaD1, kontekst, podpisHmac, SEKRET_PROXY, SEKRET_WORKERA, srodowisko, type BazaTestowa, type Wywolanie } from "./mocks";
import { post, rodzajePoczty, sesja, webhook, wiersz, wywolaj, zamow } from "./sprzedaz";

afterEach(() => vi.unstubAllGlobals());

const BRIEF = "Pozwany nie zapłacił należności z faktury z marca 2026 na kwotę 2400 zł. Sąd wydał nakaz zapłaty w postępowaniu upominawczym, "
  + "którego nie odebrałem w terminie, bo wyjechałem. Chcę wnieść sprzeciw i podnieść zarzut przedawnienia, bo umowa pochodzi z 2019 roku, "
  + "a ostatnia płatność była w 2020 roku. Mam wydruk umowy i korespondencję e-mail z wierzycielem.";

const RUNDA = "SĘDZIA: Na jakiej podstawie wnosi Pan sprzeciw?\nPEŁNOMOCNIK PRZECIWNIKA: Termin na sprzeciw już upłynął.";
const OCENA = JSON.stringify({
  scoring: 140, uzasadnienie_scoringu: "Silna pozycja co do przedawnienia.",
  ryzyka: [{ tytul: "Termin sprzeciwu", opis: "Możliwe uchybienie terminu.", podstawa: "art. 505 KPC" }],
  spojnosc: "Dobra.", ton: "Spokojny.", przepisy_powolane: ["art. 117 KC"], rekomendacje: ["Zgromadź dowód doręczenia."],
});
const SKRYPT = JSON.stringify({
  pytania: [{ pytanie: "Kiedy zawarto umowę?", sugerowana_odpowiedz: "W 2019 r.", uwaga: "Wskaż umowę." }],
  kierunki_orzecznicze: [{ przepis: "art. 118 KC", sygnatura: "III CZP 53/04", znaczenie: "Termin przedawnienia." }],
});

const ZRODLA = {
  wersja: 1, zapytania: ["art. 118 KC"],
  przepisy: [{ id: "P1", oznaczenie: "art. 118 KC", akt: "Kodeks cywilny", numer: "118", tresc: "Termin przedawnienia wynosi sześć lat." }],
  orzeczenia: [{ id: "O1", sygnatura: "III CZP 53/04", sad: "SN", data: "2004-10-21", teza: "Przedawnienie roszczeń." }],
  brak: [],
};

/**
 * Proxy odpowiada po kolei: kolejne odpowiedzi modelu albo błąd. Każde wywołanie kroku (runda, ocena, skrypt)
 * dostaje 200 z treścią lub 503. Trasa /zrodla odpowiada źródłami (zrodla = null: 503 bazy LEX) i nie zużywa kolejki.
 */
function proxyZModelem(...odpowiedzi: Array<string | null>) {
  return proxyZModelemIZrodlami(ZRODLA, ...odpowiedzi);
}

function proxyZModelemIZrodlami(zrodla: unknown, ...odpowiedzi: Array<string | null>) {
  const kolejka = [...odpowiedzi];
  return mockFetch((w: Wywolanie) => {
    if (w.adres === "https://proxy.test/engine/lexarena/zrodla") {
      return zrodla
        ? new Response(JSON.stringify({ ok: true, zrodla }), { status: 200 })
        : new Response(JSON.stringify({ ok: false, kod: "baza_obciazona" }), { status: 503 });
    }
    if (!w.adres.startsWith("https://proxy.test/engine/lexarena/")) return new Response("{}", { status: 202 });
    const tresc = kolejka.shift();
    if (tresc === null || tresc === undefined) return new Response(JSON.stringify({ ok: false, kod: "przekroczony_czas" }), { status: 503 });
    return new Response(JSON.stringify({ ok: true, odpowiedz: tresc, model: "claude-opus-5" }), { status: 200 });
  });
}

async function kupione(produktId = "lexarena-solo") {
  const db = bazaD1();
  const { tresc } = await zamow(db, produktId, "ola@example.com");
  mockFetch();
  await webhook(sesja(tresc.zamowienieId as string, produktId, {
    subscription: null, amount_total: PRODUKTY[produktId].cenaGr, currency: "pln",
  }), db);
  return { db, zamowienieId: tresc.zamowienieId as string, token: tresc.token as string };
}

const nowaSesja = async (db: BazaTestowa, z: { zamowienieId: string; token: string }, nadpisz: Record<string, unknown> = {}) => {
  const odp = await post("/lexarena/sesje", { zamowienie: z.zamowienieId, token: z.token, kategoria: "windykacja", brief: BRIEF, ...nadpisz }, db);
  return { odp, tresc: await odp.json() as { sesjaId?: string; kod?: string } };
};

const tura = (db: BazaTestowa, z: { token: string }, sesjaId: string, dane: Record<string, unknown> = {}) =>
  post(`/lexarena/sesje/${sesjaId}/tura`, { token: z.token, ...dane }, db);
const raport = (db: BazaTestowa, z: { token: string }, sesjaId: string, krok: number) =>
  post(`/lexarena/sesje/${sesjaId}/raport`, { token: z.token, krok }, db);

describe("Czyste funkcje LexArena", () => {
  it("podzielRunde rozdziela role, a bez znaczników zwraca całość jako pytanie sędziego", () => {
    expect(podzielRunde(RUNDA)).toEqual({ sedzia: "Na jakiej podstawie wnosi Pan sprzeciw?", przeciwnik: "Termin na sprzeciw już upłynął." });
    expect(podzielRunde("sędzia: Pytanie?\n\npełnomocnik przeciwnika: Zarzut.")).toEqual({ sedzia: "Pytanie?", przeciwnik: "Zarzut." });
    expect(podzielRunde("Tylko jedno zdanie.")).toEqual({ sedzia: "Tylko jedno zdanie.", przeciwnik: "" });
  });

  it("wytnijObiektJson wyciąga obiekt z tekstu i z bloku kodu, a śmieci daje null", () => {
    expect(wytnijObiektJson('Oto: ```json\n{"a": 1}\n``` koniec')).toEqual({ a: 1 });
    expect(wytnijObiektJson("brak obiektu")).toBeNull();
    expect(wytnijObiektJson("{zepsuty")).toBeNull();
    expect(wytnijObiektJson("[1,2]")).toBeNull();
  });

  it("normalizujOcene ogranicza scoring do 0-100, przycina pola i odrzuca brak scoringu", () => {
    const o = normalizujOcene(JSON.parse(OCENA)) as { scoring: number; ryzyka: unknown[] };
    expect(o.scoring).toBe(100);
    expect(o.ryzyka).toHaveLength(1);
    expect((normalizujOcene({ scoring: -5 }) as { scoring: number }).scoring).toBe(0);
    expect(normalizujOcene({ ryzyka: [] })).toBeNull();
    const ryzyk = normalizujOcene({ scoring: 50, ryzyka: Array.from({ length: 9 }, (_, i) => ({ tytul: `R${i}`, opis: "x" })) }) as { ryzyka: unknown[] };
    expect(ryzyk.ryzyka).toHaveLength(5);
  });

  it("normalizujSkrypt zachowuje dziesięć pytań i odrzuca skrypt bez pytań", () => {
    const s = normalizujSkrypt(JSON.parse(SKRYPT)) as { pytania: Array<{ sugerowanaOdpowiedz: string }>; kierunkiOrzecznicze: Array<{ sygnatura: string }> };
    expect(s.pytania[0].sugerowanaOdpowiedz).toBe("W 2019 r.");
    expect(s.kierunkiOrzecznicze).toHaveLength(1);
    expect(s.kierunkiOrzecznicze[0].sygnatura).toBe("III CZP 53/04");
    // Sygnatura jest opcjonalna: bez niej pole jest puste, a kierunek zostaje.
    const bez = normalizujSkrypt({ pytania: [{ pytanie: "P", sugerowana_odpowiedz: "O" }], kierunki_orzecznicze: [{ przepis: "art. 117 KC", znaczenie: "Z." }] }) as { kierunkiOrzecznicze: Array<{ przepis: string; sygnatura: string }> };
    expect(bez.kierunkiOrzecznicze).toEqual([{ przepis: "art. 117 KC", sygnatura: "", znaczenie: "Z." }]);
    expect(normalizujSkrypt({ pytania: [] })).toBeNull();
    const wiele = normalizujSkrypt({ pytania: Array.from({ length: 14 }, () => ({ pytanie: "P", sugerowana_odpowiedz: "O" })) }) as { pytania: unknown[] };
    expect(wiele.pytania).toHaveLength(10);
  });
});

describe("Dostęp i nowa sesja LexArena", () => {
  it("dostęp tylko z tokenem zamówienia: limity pakietu i lista sesji", async () => {
    const { db, zamowienieId, token } = await kupione();
    expect((await wywolaj(`/lexarena/dostep/${zamowienieId}?token=zly`, {}, db)).status).toBe(404);
    const odp = await wywolaj(`/lexarena/dostep/${zamowienieId}?token=${token}`, {}, db);
    expect(await odp.json()).toMatchObject({ pakiet: "lexarena-solo", sesjiLimit: 1, rundLimit: 20, aktywny: true, sesje: [] });
  });

  it("zamówienie nieopłacone nie daje dostępu", async () => {
    const db = bazaD1();
    const { tresc } = await zamow(db, "lexarena-solo", "ola@example.com");
    expect((await wywolaj(`/lexarena/dostep/${tresc.zamowienieId}?token=${tresc.token}`, {}, db)).status).toBe(404);
  });

  it("sprawa karna nie jest odrzucana automatycznie (rejestr § 14, Z-3)", async () => {
    const z = await kupione();
    const karna = await nowaSesja(z.db, z, { kategoria: "podejrzany" });
    expect(karna.odp.status).toBe(200);
    expect(karna.tresc.kod).toBeUndefined();
    expect(wiersz(z.db, "SELECT kategoria FROM lexarena_sesje")).toMatchObject({ kategoria: "podejrzany" });
  });

  it("opis sprawy nie jest obcinany po cichu: 20 000 znaków w całości, dłuższy — jawny błąd (L-8)", async () => {
    const z = await kupione();
    const dlugi = await nowaSesja(z.db, z, { brief: "a".repeat(20_001) });
    expect(dlugi.odp.status).toBe(400);
    expect(dlugi.tresc.kod).toBe("dlugi_opis");
    const pelny = await nowaSesja(z.db, z, { brief: "b".repeat(20_000) });
    expect(pelny.odp.status).toBe(200);
    expect((wiersz(z.db, "SELECT brief FROM lexarena_sesje") as { brief: string }).brief.length).toBe(20_000);
  });

  it("nowa sesja: wymaga rodzaju sprawy i opisu, respektuje limit sesji pakietu", async () => {
    const z = await kupione();
    expect((await nowaSesja(z.db, z, { kategoria: "zla" })).odp.status).toBe(400);
    expect((await nowaSesja(z.db, z, { brief: "za krótki opis" })).tresc.kod).toBe("krotki_opis");
    const pierwsza = await nowaSesja(z.db, z);
    expect(pierwsza.odp.status).toBe(200);
    expect(wiersz(z.db, "SELECT status, rundy, kategoria FROM lexarena_sesje")).toMatchObject({ status: "w_toku", rundy: 0, kategoria: "windykacja" });
    const druga = await nowaSesja(z.db, z);
    expect(druga.odp.status).toBe(409);
    expect(druga.tresc.kod).toBe("limit_sesji");
  });

  it("Premium daje trzy sesje, wygasły dostęp blokuje nowe sesje", async () => {
    const z = await kupione("lexarena-premium");
    for (let i = 0; i < 3; i++) expect((await nowaSesja(z.db, z)).odp.status).toBe(200);
    expect((await nowaSesja(z.db, z)).odp.status).toBe(409);
    z.db.surowa.prepare("UPDATE lexarena_dostepy SET dostep_do = ?").run(Date.now() - 1000);
    const wygasly = await nowaSesja(z.db, z);
    expect(wygasly.odp.status).toBe(403);
    expect(wygasly.tresc.kod).toBe("dostep_wygasl");
  });

  it("wygasły dostęp blokuje odczyt transkryptu i wcześniej zapisanego raportu", async () => {
    const z = await kupione();
    const { tresc } = await nowaSesja(z.db, z);
    z.db.surowa.prepare("UPDATE lexarena_sesje SET raport = ?, status = 'raport_gotowy' WHERE id = ?")
      .run(JSON.stringify({ ocena: { scoring: 50 }, skrypt: { pytania: [] } }), tresc.sesjaId);
    z.db.surowa.prepare("UPDATE lexarena_dostepy SET dostep_do = ? WHERE zamowienie_id = ?")
      .run(Date.now() - 1000, z.zamowienieId);

    const stan = await wywolaj(`/lexarena/sesje/${tresc.sesjaId}?token=${z.token}`, {}, z.db);
    expect(stan.status).toBe(403);
    expect(await stan.json()).toMatchObject({ kod: "dostep_wygasl" });

    const zapisanyRaport = await raport(z.db, z, tresc.sesjaId!, 1);
    expect(zapisanyRaport.status).toBe(403);
    expect(await zapisanyRaport.json()).toMatchObject({ kod: "dostep_wygasl" });
  });
});

describe("Źródła z LEX i pełny kontekst dla engine LexArena", () => {
  it("nowa sesja wywołuje /zrodla (podpisane, z kategorią i briefem) i zapisuje źródła w kolumnie zrodla", async () => {
    const z = await kupione();
    const wywolania = proxyZModelem(RUNDA);
    const { odp, tresc } = await nowaSesja(z.db, z);
    expect(odp.status).toBe(200);
    const zrodlaWywolanie = wywolania.find((w) => w.adres === "https://proxy.test/engine/lexarena/zrodla")!;
    expect(zrodlaWywolanie.naglowki.get("X-Worker-Signature")).toBe(podpisHmac(SEKRET_PROXY, zrodlaWywolanie.naglowki.get("X-Worker-Timestamp")!, zrodlaWywolanie.cialo));
    expect(JSON.parse(zrodlaWywolanie.cialo)).toEqual({ sesja_id: tresc.sesjaId, kategoria: "windykacja", brief: BRIEF });
    expect(JSON.parse(wiersz<{ zrodla: string }>(z.db, "SELECT zrodla FROM lexarena_sesje").zrodla)).toEqual(ZRODLA);

    // Pierwsza runda niesie zapisane źródła.
    await tura(z.db, z, tresc.sesjaId!);
    const runda = JSON.parse(wywolania.find((w) => w.adres === "https://proxy.test/engine/lexarena/runda")!.cialo);
    expect(runda.zrodla).toEqual(ZRODLA);
  });

  it("błąd wyszukiwania źródeł (503 bazy, brak proxy) nie blokuje sesji: kolumna pusta, runda idzie bez źródeł", async () => {
    const z = await kupione();
    const wywolania = proxyZModelemIZrodlami(null, RUNDA);
    const { odp, tresc } = await nowaSesja(z.db, z);
    expect(odp.status).toBe(200);
    expect(wiersz<{ zrodla: string | null }>(z.db, "SELECT zrodla FROM lexarena_sesje").zrodla).toBeNull();
    expect((await tura(z.db, z, tresc.sesjaId!)).status).toBe(200);
    const runda = JSON.parse(wywolania.find((w) => w.adres.endsWith("/engine/lexarena/runda"))!.cialo);
    expect(runda.zrodla).toEqual({ brak: ["zrodla_niedostepne"] });
  });

  it("wyjątek sieci przy /zrodla też nie blokuje sesji", async () => {
    const z = await kupione();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("siec"); }));
    const { odp } = await nowaSesja(z.db, z);
    expect(odp.status).toBe(200);
    expect(wiersz<{ zrodla: string | null }>(z.db, "SELECT zrodla FROM lexarena_sesje").zrodla).toBeNull();
  });

  it("tura przekazuje cały brief i pełny transkrypt bez skracania i bez okna ośmiu wpisów", async () => {
    const z = await kupione();
    const dlugiBrief = `${BRIEF} ${"Dodatkowy kontekst sprawy. ".repeat(150)}`.slice(0, 5000);
    const { tresc } = await nowaSesja(z.db, z, { brief: dlugiBrief });
    const dlugi = "x".repeat(2500);
    const wpisyD1 = Array.from({ length: 12 }, (_, i) => ({ rola: i % 3 === 0 ? "uzytkownik" : i % 3 === 1 ? "sedzia" : "przeciwnik", tresc: `${i}:${dlugi}`, czas: 1 }));
    z.db.surowa.prepare("UPDATE lexarena_sesje SET transkrypt = ?, rundy = 4 WHERE id = ?").run(JSON.stringify(wpisyD1), tresc.sesjaId);
    const wywolania = proxyZModelem(RUNDA);
    expect((await tura(z.db, z, tresc.sesjaId!, { odpowiedz: "Odpowiedź uczestnika." })).status).toBe(200);
    const cialo = JSON.parse(wywolania.find((w) => w.adres.endsWith("/engine/lexarena/runda"))!.cialo);
    expect(cialo.brief).toBe(dlugiBrief.trim());
    expect(cialo.transkrypt).toHaveLength(12);
    expect(cialo.transkrypt[0]).toEqual({ rola: "uzytkownik", tresc: `0:${dlugi}` });
    expect(cialo).toMatchObject({ odpowiedz: "Odpowiedź uczestnika.", runda: 5, rund_limit: 20 });
  });

  it("transkrypt większy niż 200 KB: 413 transkrypt_zbyt_duzy i brak wywołania engine (runda i raport)", async () => {
    const z = await kupione();
    const { tresc } = await nowaSesja(z.db, z);
    const ogromny = Array.from({ length: 5 }, () => ({ rola: "uzytkownik", tresc: "y".repeat(45_000), czas: 1 }));
    z.db.surowa.prepare("UPDATE lexarena_sesje SET transkrypt = ?, rundy = 5 WHERE id = ?").run(JSON.stringify(ogromny), tresc.sesjaId);
    const wywolania = proxyZModelem(RUNDA);
    const odp = await tura(z.db, z, tresc.sesjaId!, { odpowiedz: "Odpowiedź." });
    expect(odp.status).toBe(413);
    expect((await odp.json() as { kod: string }).kod).toBe("transkrypt_zbyt_duzy");
    const raportOdp = await raport(z.db, z, tresc.sesjaId!, 1);
    expect(raportOdp.status).toBe(413);
    expect(wywolania.some((w) => /\/engine\/lexarena\/(runda|ocena|skrypt)$/.test(w.adres))).toBe(false);
  });
});

describe("Rundy sesji LexArena", () => {
  it("pierwsza runda bez odpowiedzi: pytanie sędziego i zarzut przeciwnika, zlecenie podpisane do proxy", async () => {
    const z = await kupione();
    const { tresc } = await nowaSesja(z.db, z);
    const wywolania = proxyZModelem(RUNDA);
    const odp = await tura(z.db, z, tresc.sesjaId!);
    expect(odp.status).toBe(200);
    expect(await odp.json()).toMatchObject({ rundy: 1, rundLimit: 20, koniec: false, sedzia: "Na jakiej podstawie wnosi Pan sprzeciw?", przeciwnik: "Termin na sprzeciw już upłynął." });
    expect(wywolania.some((w) => w.adres.endsWith("/engine/asystent"))).toBe(false);
    const zlecenie = wywolania.find((w) => w.adres === "https://proxy.test/engine/lexarena/runda")!;
    expect(zlecenie.naglowki.get("X-Worker-Signature")).toBe(podpisHmac(SEKRET_PROXY, zlecenie.naglowki.get("X-Worker-Timestamp")!, zlecenie.cialo));
    // Sesja założona bez źródeł (brak nasłuchu proxy przy zakładaniu): engine dostaje zamiennik bez źródeł.
    expect(JSON.parse(zlecenie.cialo)).toEqual({
      sesja_id: tresc.sesjaId, kategoria: "windykacja", brief: BRIEF, zrodla: { brak: ["zrodla_niedostepne"] },
      transkrypt: [], odpowiedz: "", runda: 1, rund_limit: 20,
    });
    const s = wiersz<{ transkrypt: string; rundy: number }>(z.db, "SELECT transkrypt, rundy FROM lexarena_sesje");
    expect(s.rundy).toBe(1);
    expect(JSON.parse(s.transkrypt).map((w: { rola: string }) => w.rola)).toEqual(["sedzia", "przeciwnik"]);
  });

  it("kolejne rundy wymagają odpowiedzi, a historia z odpowiedziami idzie do modelu", async () => {
    const z = await kupione();
    const { tresc } = await nowaSesja(z.db, z);
    const wywolania = proxyZModelem(RUNDA, "SĘDZIA: Kiedy zawarto umowę?\nPEŁNOMOCNIK PRZECIWNIKA: Proszę o dowód.");
    await tura(z.db, z, tresc.sesjaId!);
    const bez = await tura(z.db, z, tresc.sesjaId!);
    expect(bez.status).toBe(400);
    expect((await bez.json() as { kod: string }).kod).toBe("brak_odpowiedzi");
    const odp = await tura(z.db, z, tresc.sesjaId!, { odpowiedz: "Sprzeciw opieram na przedawnieniu roszczenia." });
    expect(odp.status).toBe(200);
    const zlecenia = wywolania.filter((w) => w.adres === "https://proxy.test/engine/lexarena/runda").map((w) => JSON.parse(w.cialo));
    expect(zlecenia[1].odpowiedz).toBe("Sprzeciw opieram na przedawnieniu roszczenia.");
    expect(zlecenia[1].runda).toBe(2);
    expect(zlecenia[1].transkrypt.map((h: { rola: string }) => h.rola)).toEqual(["sedzia", "przeciwnik"]);
    const s = wiersz<{ transkrypt: string; rundy: number }>(z.db, "SELECT transkrypt, rundy FROM lexarena_sesje");
    expect(s.rundy).toBe(2);
    expect(JSON.parse(s.transkrypt).map((w: { rola: string }) => w.rola)).toEqual(["sedzia", "przeciwnik", "uzytkownik", "sedzia", "przeciwnik"]);
  });

  it("limit rund pakietu: po wyczerpaniu 409 limit_rund", async () => {
    const z = await kupione();
    z.db.surowa.prepare("UPDATE lexarena_dostepy SET rund_limit = 1").run();
    const { tresc } = await nowaSesja(z.db, z);
    proxyZModelem(RUNDA);
    const pierwsza = await tura(z.db, z, tresc.sesjaId!);
    expect(await pierwsza.json()).toMatchObject({ rundy: 1, koniec: true });
    const druga = await tura(z.db, z, tresc.sesjaId!, { odpowiedz: "Odpowiedź uczestnika." });
    expect(druga.status).toBe(409);
    expect((await druga.json() as { kod: string }).kod).toBe("limit_rund");
  });

  it("model niedostępny: 503, a stan sesji bez zmian (ponowienie nie traci rundy)", async () => {
    const z = await kupione();
    const { tresc } = await nowaSesja(z.db, z);
    proxyZModelem(null, RUNDA);
    const odp = await tura(z.db, z, tresc.sesjaId!);
    expect(odp.status).toBe(503);
    expect(wiersz<{ rundy: number }>(z.db, "SELECT rundy FROM lexarena_sesje").rundy).toBe(0);
    expect((await tura(z.db, z, tresc.sesjaId!)).status).toBe(200);
  });

  it("zły token, obca sesja i zakończona sesja nie przyjmują rund", async () => {
    const z = await kupione();
    const { tresc } = await nowaSesja(z.db, z);
    proxyZModelem(RUNDA);
    expect((await post(`/lexarena/sesje/${tresc.sesjaId}/tura`, { token: "zly" }, z.db)).status).toBe(404);
    z.db.surowa.prepare("UPDATE lexarena_sesje SET status = 'zakonczona'").run();
    expect((await tura(z.db, z, tresc.sesjaId!)).status).toBe(409);
  });

  it("GET sesji z tokenem zwraca przebieg, bez tokenu 404", async () => {
    const z = await kupione();
    const { tresc } = await nowaSesja(z.db, z);
    proxyZModelem(RUNDA);
    await tura(z.db, z, tresc.sesjaId!);
    expect((await wywolaj(`/lexarena/sesje/${tresc.sesjaId}?token=zly`, {}, z.db)).status).toBe(404);
    const stan = await (await wywolaj(`/lexarena/sesje/${tresc.sesjaId}?token=${z.token}`, {}, z.db)).json() as { transkrypt: unknown[]; rundy: number; raport: unknown };
    expect(stan.rundy).toBe(1);
    expect(stan.transkrypt).toHaveLength(2);
    expect(stan.raport).toBeNull();
  });
});

describe("Raport sesji LexArena", () => {
  async function sesjaZOdpowiedzia() {
    const z = await kupione();
    const { tresc } = await nowaSesja(z.db, z);
    proxyZModelem(RUNDA, "SĘDZIA: Kiedy zawarto umowę?\nPEŁNOMOCNIK PRZECIWNIKA: Proszę o dowód.");
    await tura(z.db, z, tresc.sesjaId!);
    await tura(z.db, z, tresc.sesjaId!, { odpowiedz: "Sprzeciw opieram na przedawnieniu." });
    return { ...z, sesjaId: tresc.sesjaId! };
  }

  it("raport nie powstaje, dopóki uczestnik nie odpowiedział na żadne pytanie", async () => {
    const z = await kupione();
    const { tresc } = await nowaSesja(z.db, z);
    proxyZModelem(RUNDA);
    await tura(z.db, z, tresc.sesjaId!);
    const odp = await raport(z.db, z, tresc.sesjaId!, 1);
    expect(odp.status).toBe(409);
    expect((await odp.json() as { kod: string }).kod).toBe("za_krotka_sesja");
  });

  it("dwa kroki: ocena, potem skrypt; po drugim sesja ma raport, status raport_gotowy i mail z odsyłaczem", async () => {
    const z = await sesjaZOdpowiedzia();
    const wywolania = proxyZModelem(OCENA, SKRYPT);
    const krok1 = await (await raport(z.db, z, z.sesjaId, 1)).json() as { gotowy: boolean; raport: { ocena: { scoring: number } } };
    expect(krok1.gotowy).toBe(false);
    expect(krok1.raport.ocena.scoring).toBe(100);
    expect(wiersz<{ status: string }>(z.db, "SELECT status FROM lexarena_sesje").status).toBe("zakonczona");

    const krok2 = await (await raport(z.db, z, z.sesjaId, 2)).json() as { gotowy: boolean; raport: { skrypt: { pytania: unknown[] } } };
    expect(krok2.gotowy).toBe(true);
    expect(krok2.raport.skrypt.pytania).toHaveLength(1);
    expect(wiersz<{ status: string }>(z.db, "SELECT status FROM lexarena_sesje").status).toBe("raport_gotowy");
    expect(rodzajePoczty(z.db)).toContain("lexarena-raport");
    // Poza wywołaniami proxy jest jeszcze wysyłka e-maila z raportem (Resend) — liczymy tylko engine LexArena.
    const doEngine = wywolania.filter((w) => w.adres.startsWith("https://proxy.test"));
    expect(wywolania.some((w) => w.adres.startsWith("https://api.resend.com/"))).toBe(true);
    const sciezki = doEngine.map((w) => w.adres.replace("https://proxy.test", ""));
    expect(sciezki).toEqual(["/engine/lexarena/ocena", "/engine/lexarena/skrypt"]);
    const wSkrypcie = JSON.parse(doEngine[1].cialo) as { kategoria: string; brief: string; transkrypt: unknown[]; rund_limit: number };
    expect(wSkrypcie).toMatchObject({ kategoria: "windykacja", brief: BRIEF, rund_limit: 20 });
    expect(wSkrypcie.transkrypt).toHaveLength(5);

    // ponowne wywołanie kroku nie zleca modelowi niczego drugi raz
    const przed = wywolania.length;
    expect((await raport(z.db, z, z.sesjaId, 1)).status).toBe(200);
    expect(wywolania.length).toBe(przed);
  });

  it("krok 2 przed krokiem 1: 409; błędny krok: 400; odpowiedź modelu bez JSON: 502", async () => {
    const z = await sesjaZOdpowiedzia();
    proxyZModelem("To nie jest JSON", OCENA);
    expect((await raport(z.db, z, z.sesjaId, 2)).status).toBe(409);
    expect((await raport(z.db, z, z.sesjaId, 3)).status).toBe(400);
    expect((await raport(z.db, z, z.sesjaId, 1)).status).toBe(502);
    expect((await raport(z.db, z, z.sesjaId, 1)).status).toBe(200);
  });

  it("dane raportu dla witryny (PDF): tylko z sekretem i tokenem, tylko gdy raport kompletny", async () => {
    const z = await sesjaZOdpowiedzia();
    const sekret = { "X-Worker-Secret": SEKRET_WORKERA };
    expect((await wywolaj(`/internal/lexarena/raport/${z.sesjaId}?token=${z.token}`, {}, z.db)).status).toBe(401);
    expect((await wywolaj(`/internal/lexarena/raport/${z.sesjaId}?token=${z.token}`, { headers: sekret }, z.db)).status).toBe(404);
    proxyZModelem(OCENA, SKRYPT);
    await raport(z.db, z, z.sesjaId, 1);
    expect((await wywolaj(`/internal/lexarena/raport/${z.sesjaId}?token=${z.token}`, { headers: sekret }, z.db)).status).toBe(409);
    await raport(z.db, z, z.sesjaId, 2);
    expect((await wywolaj(`/internal/lexarena/raport/${z.sesjaId}?token=zly`, { headers: sekret }, z.db)).status).toBe(404);
    const odp = await (await wywolaj(`/internal/lexarena/raport/${z.sesjaId}?token=${z.token}`, { headers: sekret }, z.db)).json() as Record<string, unknown>;
    expect(odp).toMatchObject({ ok: true, sesjaId: z.sesjaId, kategoria: "windykacja" });
    expect(odp.raport).toHaveProperty("ocena.scoring", 100);
  });
});

describe("Lista oczekujących LexArena", () => {
  it("wpis przez trasę z sekretem obniża cenę dopiero po potwierdzeniu adresu odsyłaczem z wiadomości", async () => {
    const db = bazaD1();
    const poczta = mockFetch();
    expect((await post("/internal/lexarena/lista", { email: "ola@example.com" }, db)).status).toBe(401);
    expect((await post("/internal/lexarena/lista", { email: "zly" }, db, { "X-Worker-Secret": SEKRET_WORKERA })).status).toBe(400);
    expect((await post("/internal/lexarena/lista", { email: "Ola@Example.com", zrodlo: "formularz" }, db, { "X-Worker-Secret": SEKRET_WORKERA })).status).toBe(200);
    await post("/internal/lexarena/lista", { email: "ola@example.com" }, db, { "X-Worker-Secret": SEKRET_WORKERA });
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM lexarena_lista").n).toBe(1);
    // Bez potwierdzenia (dowolny adres wpisany w formularz) rabatu nie ma.
    expect((await zamow(db, "lexarena-solo", "ola@example.com")).tresc).toMatchObject({ rabat: null });
    const odsylacze = poczta.filter((w) => w.adres.startsWith("https://api.resend.com/"))
      .map((w) => (JSON.parse(w.cialo) as { html: string }).html.match(/e-kancelaria\.app\/lexarena\/potwierdz\?token=([0-9a-f]{64})/)?.[1]);
    const token = odsylacze.at(-1) as string;
    expect(token).toBeTruthy();
    // Odsyłacz prowadzi na stronę z przyciskiem; samo otwarcie (GET, np. skaner poczty) niczego nie potwierdza.
    expect((await wywolaj(`/lexarena/lista/potwierdz?token=${token}`, {}, db)).status).toBe(404);
    expect((await zamow(db, "lexarena-solo", "ola@example.com")).tresc).toMatchObject({ rabat: null });
    expect((await post("/lexarena/lista/potwierdz", { token: "0".repeat(64) }, db)).status).toBe(404);
    expect((await post("/lexarena/lista/potwierdz", { token }, db)).status).toBe(200);
    const { tresc } = await zamow(db, "lexarena-solo", "ola@example.com");
    expect(tresc).toMatchObject({ kwotaGr: PRODUKTY["lexarena-solo"].cenaWczesnaGr, kwotaNettoGr: 47_900, rabat: "early-access" });
  });
});

describe("Retencja LexArena", () => {
  it("cron tygodniowy usuwa transkrypty i raporty sesji po wygaśnięciu dostępu, a samo prawo dostępu zostaje", async () => {
    const z = await kupione();
    const { tresc } = await nowaSesja(z.db, z);
    z.db.surowa.prepare("UPDATE lexarena_sesje SET transkrypt = ?, raport = ?, zrodla = ? WHERE id = ?").run('[{"rola":"uzytkownik","tresc":"x"}]', "{}", JSON.stringify(ZRODLA), tresc.sesjaId);
    const cron = async () => {
      const ctx = kontekst();
      await worker.scheduled({ cron: "0 3 * * 1", scheduledTime: Date.now(), noRetry() {} } as ScheduledController, srodowisko(z.db), ctx as unknown as ExecutionContext);
      await ctx.dokoncz();
    };
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    mockFetch();
    await cron();
    expect(wiersz<{ n: number }>(z.db, "SELECT COUNT(*) AS n FROM lexarena_sesje").n).toBe(1);
    expect(wiersz<{ zrodla: string }>(z.db, "SELECT zrodla FROM lexarena_sesje").zrodla).toContain("III CZP 53/04");
    z.db.surowa.prepare("UPDATE lexarena_dostepy SET dostep_do = ?").run(Date.now() - 1000);
    await cron();
    expect(wiersz<{ n: number }>(z.db, "SELECT COUNT(*) AS n FROM lexarena_sesje").n).toBe(0);
    expect(wiersz<{ n: number }>(z.db, "SELECT COUNT(*) AS n FROM lexarena_dostepy").n).toBe(1);
  });
});
