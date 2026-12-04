// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { parametrySesjiProduktu, type DaneSesjiProduktu } from "./stripe-produkty";

const TOKEN = "a".repeat(64);
const ID = "11111111-2222-4333-8444-555555555555";
const OPCJE = { origin: "https://e-kancelaria.app", token: TOKEN, faktury: false };

const abonament: DaneSesjiProduktu = {
  zamowienieId: ID, produktId: "b2b-starter", nazwa: "Starter", rodzaj: "abonament", email: "kancelaria@example.com",
  kwotaGr: 4_900, waluta: "eur", opis: "Do 50 analiz miesięcznie · API access · 7-warstwowa diagnostyka",
};
const jednorazowy: DaneSesjiProduktu = {
  zamowienieId: ID, produktId: "lexarena-solo", nazwa: "LexArena Solo", rodzaj: "jednorazowy", email: "ola@example.com",
  kwotaGr: 47_900, waluta: "pln", opis: "1 sesja symulacji (30-45 min)",
};

describe("parametrySesjiProduktu: abonament (Stripe Checkout w trybie subscription)", () => {
  const p = parametrySesjiProduktu(abonament, OPCJE);

  it("tryb subscription, cena z price_data z comiesięcznym odnawianiem, bez obiektów w Stripe", () => {
    expect(p.get("mode")).toBe("subscription");
    expect(p.get("line_items[0][price_data][currency]")).toBe("eur");
    expect(p.get("line_items[0][price_data][unit_amount]")).toBe("4900");
    expect(p.get("line_items[0][price_data][recurring][interval]")).toBe("month");
    expect(p.get("line_items[0][quantity]")).toBe("1");
    expect([...p.keys()].some((k) => k.startsWith("line_items[0][price]"))).toBe(false);
  });

  it("nazwa pozycji mówi o abonamencie miesięcznym, opis ze strony", () => {
    expect(p.get("line_items[0][price_data][product_data][name]")).toBe("Starter (abonament miesięczny) — e-kancelaria.app");
    expect(p.get("line_items[0][price_data][product_data][description]")).toContain("Do 50 analiz miesięcznie");
  });

  it("identyfikator zamówienia jest w sesji i w subskrypcji (odnowienia, zwroty i spory)", () => {
    for (const prefiks of ["metadata", "subscription_data[metadata]"]) {
      expect(p.get(`${prefiks}[zamowienieId]`)).toBe(ID);
      expect(p.get(`${prefiks}[produktId]`)).toBe("b2b-starter");
      expect(p.get(`${prefiks}[serwis]`)).toBe("e-kancelaria");
    }
    expect([...p.keys()].some((k) => k.startsWith("payment_intent_data"))).toBe(false);
  });

  it("odsyłacze wracają na stronę zamówienia z tokenem, anulowanie z flagą", () => {
    expect(p.get("success_url")).toBe(`https://e-kancelaria.app/zamowienie/${ID}?token=${TOKEN}`);
    expect(p.get("cancel_url")).toBe(`https://e-kancelaria.app/zamowienie/${ID}?token=${TOKEN}&anulowano=1`);
    expect(p.get("customer_email")).toBe("kancelaria@example.com");
    expect(p.get("locale")).toBe("pl");
  });

  it("faktury: NIP zbierany, ale invoice_creation tylko poza subskrypcją (Stripe nie przyjmuje go w trybie subscription)", () => {
    const z = parametrySesjiProduktu(abonament, { ...OPCJE, faktury: true });
    expect(z.get("tax_id_collection[enabled]")).toBe("true");
    expect(z.has("invoice_creation[enabled]")).toBe(false);
  });
});

describe("parametrySesjiProduktu: płatność jednorazowa (LexArena, VIP)", () => {
  const p = parametrySesjiProduktu(jednorazowy, OPCJE);

  it("tryb payment bez cyklu odnawiania, kwota early-access z zamówienia", () => {
    expect(p.get("mode")).toBe("payment");
    expect(p.get("line_items[0][price_data][unit_amount]")).toBe("47900");
    expect(p.get("line_items[0][price_data][currency]")).toBe("pln");
    expect(p.has("line_items[0][price_data][recurring][interval]")).toBe(false);
    expect(p.get("line_items[0][price_data][product_data][name]")).toBe("LexArena Solo — e-kancelaria.app");
  });

  it("identyfikator zamówienia w sesji i w płatności (zwrot, spór)", () => {
    expect(p.get("metadata[zamowienieId]")).toBe(ID);
    expect(p.get("payment_intent_data[metadata][zamowienieId]")).toBe(ID);
    expect(p.get("payment_intent_data[metadata][serwis]")).toBe("e-kancelaria");
    expect([...p.keys()].some((k) => k.startsWith("subscription_data"))).toBe(false);
  });

  it("faktura do płatności jednorazowej tylko po włączeniu STRIPE_FAKTURY", () => {
    expect(p.has("invoice_creation[enabled]")).toBe(false);
    const z = parametrySesjiProduktu(jednorazowy, { ...OPCJE, faktury: true });
    expect(z.get("invoice_creation[enabled]")).toBe("true");
    expect(z.get("tax_id_collection[enabled]")).toBe("true");
  });

  it("opis dłuższy niż 500 znaków jest przycinany", () => {
    const z = parametrySesjiProduktu({ ...jednorazowy, opis: "x".repeat(900) }, OPCJE);
    expect(z.get("line_items[0][price_data][product_data][description]")).toHaveLength(500);
  });
});

describe("parametrySesjiProduktu: plan konta płatny rocznie (Konto Podstawowe)", () => {
  const roczny: DaneSesjiProduktu = {
    zamowienieId: ID, produktId: "konto-podstawowe", nazwa: "Konto Podstawowe", rodzaj: "abonament", email: "jan@example.com",
    kwotaGr: 5_904, waluta: "eur", opis: "Cena netto 48 € + VAT 23% 11,04 € = 59,04 € brutto · Przestrzeń na pliki 50 MB", okres: "year",
  };

  it("subskrypcja w EUR z odnawianiem rocznym, kwotą brutto za 12 miesięcy i rozbiciem netto/brutto w opisie", () => {
    const p = parametrySesjiProduktu(roczny, OPCJE);
    expect(p.get("mode")).toBe("subscription");
    expect(p.get("line_items[0][price_data][recurring][interval]")).toBe("year");
    expect(p.get("line_items[0][price_data][currency]")).toBe("eur");
    expect(p.get("line_items[0][price_data][unit_amount]")).toBe("5904");
    expect(p.get("line_items[0][price_data][product_data][description]")).toContain("Cena netto 48 € + VAT 23%");
    expect(p.get("line_items[0][price_data][product_data][name]")).toBe("Konto Podstawowe (abonament roczny) — e-kancelaria.app");
  });

  it("plan miesięczny (Premium) i brak okresu w odpowiedzi starszego Workera: odnawianie miesięczne", () => {
    expect(parametrySesjiProduktu({ ...roczny, okres: "month" }, OPCJE).get("line_items[0][price_data][recurring][interval]")).toBe("month");
    expect(parametrySesjiProduktu({ ...roczny, okres: undefined }, OPCJE).get("line_items[0][price_data][recurring][interval]")).toBe("month");
  });
});
