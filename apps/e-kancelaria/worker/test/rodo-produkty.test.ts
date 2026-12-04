// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockFetch, bazaD1, type BazaTestowa } from "./mocks";
import { brutto, ciasteczko, post, sesja, ustawCene, webhook, wiersz, wiersze, wywolaj, zamow } from "./sprzedaz";

afterEach(() => vi.unstubAllGlobals());

async function konto() {
  const db = bazaD1();
  ustawCene(db, "pakiet-rodzinny", 4_900, "eur");
  mockFetch();
  const ab = await zamow(db, "pakiet-rodzinny", "kancelaria@example.com", { firma: "Kancelaria Test", nip: "1234563218" });
  await webhook(sesja(ab.tresc.zamowienieId as string, "pakiet-rodzinny"), db);
  const lex = await zamow(db, "lexarena-solo", "kancelaria@example.com");
  await webhook(sesja(lex.tresc.zamowienieId as string, "lexarena-solo", { id: "cs_test_lex", subscription: null, amount_total: brutto(79_900), currency: "pln" }), db);
  const dostep = wiersz<{ id: string }>(db, "SELECT id FROM lexarena_dostepy");
  db.surowa.prepare("INSERT INTO lexarena_sesje (id, dostep_id, kategoria, brief, transkrypt, created_at, updated_at) VALUES ('s1', ?, 'windykacja', 'opis sprawy klienta', '[{\"rola\":\"uzytkownik\",\"tresc\":\"dane\"}]', ?, ?)").run(dostep.id, Date.now(), Date.now());
  const aid = wiersz<{ id: string }>(db, "SELECT id FROM abonamenty").id;
  db.surowa.prepare("INSERT INTO abonamenty_klucze (id, abonament_id, prefiks, skrot, created_at) VALUES ('k1', ?, 'ek_live_abcd', 'skrot', ?)").run(aid, Date.now());
  const { cookie } = await ciasteczko(db, "kancelaria@example.com");
  return { db, cookie };
}

const zadaj = (db: BazaTestowa, cookie: string, sciezka: string, metoda = "GET") =>
  wywolaj(sciezka, metoda === "GET" ? { headers: { Cookie: cookie } }
    : { method: metoda, headers: { Cookie: cookie, "Content-Type": "application/json" }, body: "{}" }, db);

describe("RODO: eksport i usunięcie danych produktów", () => {
  it("eksport zawiera zamówienia, abonament i sesje LexArena konta", async () => {
    const { db, cookie } = await konto();
    const dane = JSON.parse(await (await zadaj(db, cookie, "/users/me/eksport")).text()) as { produkty: { zamowienia: Array<{ produkt_id: string; dane: string }>; abonamenty: unknown[]; lexarena: Array<{ brief: string }> } };
    expect(dane.produkty.zamowienia.map((z) => z.produkt_id).sort()).toEqual(["lexarena-solo", "pakiet-rodzinny"]);
    expect(dane.produkty.abonamenty).toHaveLength(1);
    expect(dane.produkty.lexarena).toEqual([expect.objectContaining({ brief: "opis sprawy klienta" })]);
    expect(JSON.stringify(dane)).not.toContain("access_token");
  });

  it("aktywny abonament nie blokuje usunięcia konta: subskrypcja jest anulowana w Stripe, a abonament zamknięty (rejestr § 13.2 pkt 1)", async () => {
    const { db, cookie } = await konto();
    db.surowa.prepare("UPDATE abonamenty SET stripe_subscription_id = 'sub_test123456'").run();
    const wywolania = mockFetch();
    const odp = await zadaj(db, cookie, "/users/me/usun", "POST");
    expect(odp.status).toBe(200);
    const anulowanie = wywolania.find((w) => w.adres.endsWith("/api/stripe/anuluj-subskrypcje"));
    expect(anulowanie).toBeTruthy();
    expect(JSON.parse(anulowanie!.cialo)).toEqual({ subskrypcje: ["sub_test123456"] });
    expect(anulowanie!.naglowki.get("X-Worker-Secret")).toBeTruthy();
    const ab = wiersz<{ email: string; status: string; zakonczono_at: number | null }>(db, "SELECT email, status, zakonczono_at FROM abonamenty");
    expect(ab.status).toBe("zakonczony");
    expect(ab.zakonczono_at).not.toBeNull();
    expect(ab.email).toContain("@e-kancelaria.invalid");
  });

  it("gdy Stripe nie anulował subskrypcji, konto zostaje nietknięte (502), żeby nie została płacąca subskrypcja bez konta", async () => {
    const { db, cookie } = await konto();
    db.surowa.prepare("UPDATE abonamenty SET stripe_subscription_id = 'sub_test123456'").run();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 502 })));
    const odp = await zadaj(db, cookie, "/users/me/usun", "POST");
    expect(odp.status).toBe(502);
    expect((await odp.json() as { kod: string }).kod).toBe("anulowanie_subskrypcji_nieudane");
    const ab = wiersz<{ email: string; status: string }>(db, "SELECT email, status FROM abonamenty");
    expect(ab.email).toBe("kancelaria@example.com");
    expect(ab.status).toBe("aktywny");
  });

  it("po zakończeniu abonamentu usunięcie anonimizuje zamówienia, unieważnia klucze i kasuje sesje LexArena", async () => {
    const { db, cookie } = await konto();
    db.surowa.prepare("UPDATE abonamenty SET status = 'zakonczony'").run();
    const tokenPrzed = wiersz<{ access_token: string }>(db, "SELECT access_token FROM zamowienia_produktow WHERE produkt_id = 'lexarena-solo'").access_token;
    const odp = await zadaj(db, cookie, "/users/me/usun", "POST");
    expect(odp.status).toBe(200);

    const zam = wiersze(db, "SELECT email, dane, user_id, access_token, kwota_gr, stripe_session_id, zgody_wersja FROM zamowienia_produktow") as Array<Record<string, unknown>>;
    expect(zam).toHaveLength(2);
    for (const z of zam) {
      expect(String(z.email)).toMatch(/^usuniete-[0-9a-f]{8}@e-kancelaria\.invalid$/);
      expect(z.dane).toBeNull();
      expect(z.user_id).toBeNull();
      expect(z.kwota_gr).toBeGreaterThan(0);
      expect(z.stripe_session_id).toBeTruthy();
      expect(z.zgody_wersja).toBeTruthy();
    }
    expect(zam.find((z) => z.access_token === tokenPrzed)).toBeUndefined();
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM lexarena_sesje").n).toBe(0);
    expect(wiersz<{ uniewazniono_at: number | null }>(db, "SELECT uniewazniono_at FROM abonamenty_klucze").uniewazniono_at).not.toBeNull();
    expect(String(wiersz<{ email: string }>(db, "SELECT email FROM abonamenty").email)).toContain("@e-kancelaria.invalid");
    expect(String(wiersz<{ email: string }>(db, "SELECT email FROM lexarena_dostepy").email)).toContain("@e-kancelaria.invalid");
  });

  it("adres znika z listy oczekujących LexArena", async () => {
    const db = bazaD1();
    mockFetch();
    const lex = await zamow(db, "lexarena-solo", "ola@example.com");
    await webhook(sesja(lex.tresc.zamowienieId as string, "lexarena-solo", { subscription: null, amount_total: brutto(79_900), currency: "pln" }), db);
    db.surowa.prepare("INSERT OR IGNORE INTO lexarena_lista (email, created_at) VALUES ('ola@example.com', ?)").run(Date.now());
    const { cookie } = await ciasteczko(db, "ola@example.com");
    expect((await zadaj(db, cookie, "/users/me/usun", "POST")).status).toBe(200);
    expect(wiersz<{ n: number }>(db, "SELECT COUNT(*) AS n FROM lexarena_lista").n).toBe(0);
    await post("/auth/logout", {}, db);
  });
});
