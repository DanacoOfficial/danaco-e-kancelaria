// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Pomocniki testów sprzedaży: wywołania Workera z adresem IP, zamówienia produktów, zdarzenia Stripe
 * i konto zalogowane ciasteczkiem sesji.
 */
import { signJwt } from "../src/lib/auth";
import { bruttoZNetto } from "../src/lib/produkty";
import worker from "../src/index";
import { bazaD1, kontekst, podpisHmac, SEKRET_WORKERA, srodowisko, type BazaTestowa } from "./mocks";

let licznikIp = 0;
const noweIp = () => `203.0.113.${(++licznikIp % 250) + 1}`;

export const ZGODY = {
  regulamin: true, owu: true, rodo: true, zadanieSwiadczenia: true, utrataOdstapienia: true, newsletter: false,
  wersja: "regulamin:2026-10-07;owu:2026-10-07",
};

export async function wywolaj(
  sciezka: string, opcje: RequestInit = {}, db: BazaTestowa = bazaD1(), env = srodowisko(db),
) {
  const naglowki = new Headers(opcje.headers);
  naglowki.set("cf-connecting-ip", noweIp());
  const ctx = kontekst();
  const odp = await worker.fetch(new Request(`https://api.e-kancelaria.app${sciezka}`, { ...opcje, headers: naglowki }),
    env, ctx as unknown as ExecutionContext);
  await ctx.dokoncz();
  return odp;
}

export const post = (sciezka: string, dane: unknown, db: BazaTestowa, naglowki: Record<string, string> = {}) =>
  wywolaj(sciezka, { method: "POST", body: JSON.stringify(dane), headers: { "Content-Type": "application/json", ...naglowki } }, db);

/** Kwota do zapłaty (brutto) dla ceny netto z katalogu albo z tabeli `produkty_ceny`. */
export const brutto = bruttoZNetto;

/** Cena netto produktu bez ceny w kodzie; zamówienie i kasa pobierają brutto. */
export function ustawCene(db: BazaTestowa, id: string, grosze: number, waluta = "eur") {
  db.surowa.prepare("INSERT OR REPLACE INTO produkty_ceny (produkt_id, cena_gr, waluta, ustawiono_at) VALUES (?, ?, ?, ?)")
    .run(id, grosze, waluta, Date.now());
}

export async function zamow(db: BazaTestowa, produktId: string, email = "kancelaria@example.com", dane: Record<string, unknown> = {}) {
  const odp = await post("/produkty/zamow", { produkt: produktId, email, zgody: ZGODY, dane }, db);
  return { odp, tresc: await odp.json() as Record<string, unknown> };
}

export async function webhook(zdarzenie: unknown, db: BazaTestowa) {
  const cialo = JSON.stringify(zdarzenie);
  const znacznik = String(Math.floor(Date.now() / 1000));
  return wywolaj("/webhook", {
    method: "POST", body: cialo,
    headers: { "X-Worker-Timestamp": znacznik, "X-Worker-Signature": podpisHmac(SEKRET_WORKERA, znacznik, cialo) },
  }, db);
}

let licznikZdarzen = 0;
export const zdarzenie = (typ: string, obiekt: Record<string, unknown>) => ({ id: `evt_${++licznikZdarzen}`, type: typ, data: { object: obiekt } });

export const sesja = (zamowienieId: string, produktId: string, nadpisz: Record<string, unknown> = {}) => zdarzenie("checkout.session.completed", {
  id: `cs_test_${zamowienieId.slice(0, 8)}`, payment_status: "paid", payment_intent: null, customer: "cus_1", subscription: "sub_1",
  amount_total: brutto(4900), currency: "eur",
  metadata: { zamowienieId, produktId, serwis: "e-kancelaria" }, ...nadpisz,
});

export const wiersz = <T = Record<string, unknown>>(db: BazaTestowa, sql: string, ...p: unknown[]) =>
  db.surowa.prepare(sql).get(...(p as never[])) as T;
export const wiersze = (db: BazaTestowa, sql: string, ...p: unknown[]) => db.surowa.prepare(sql).all(...(p as never[]));
export const rodzajePoczty = (db: BazaTestowa) =>
  (wiersze(db, "SELECT rodzaj FROM poczta_dziennik ORDER BY id") as Array<{ rodzaj: string }>).map((w) => w.rodzaj);

export async function ciasteczko(db: BazaTestowa, email: string): Promise<{ cookie: string; userId: string }> {
  const userId = (wiersz<{ id: string }>(db, "SELECT id FROM users WHERE email = ?", email)).id;
  const jwt = await signJwt({ sub: userId, email }, srodowisko(db).JWT_SECRET);
  return { cookie: `ek_session=${jwt}`, userId };
}
