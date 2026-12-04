// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Sesja Checkout dla produktów spoza kreatora; cena z zamówienia w Workerze, price_data bez obiektów w Stripe.

export interface DaneSesjiProduktu {
  zamowienieId: string;
  produktId: string;
  nazwa: string;
  rodzaj: "abonament" | "jednorazowy";
  email: string;
  kwotaGr: number;
  waluta: "pln" | "eur";
  opis: string;
  /** Termin wygaśnięcia sesji kasy (sekundy epoki) ustalony przez Workera razem z rezerwacją abonamentu. */
  sesjaWygasaAt?: number | null;
  /** Okres płatności abonamentu z Workera; brak = miesięczny (abonamenty sprzed planów rocznych). */
  okres?: "month" | "year" | null;
}

export interface OpcjeSesji {
  origin: string;
  token: string;
  /** STRIPE_FAKTURY=1: faktura do płatności jednorazowych i zbieranie NIP. */
  faktury: boolean;
}

export function parametrySesjiProduktu(d: DaneSesjiProduktu, o: OpcjeSesji): URLSearchParams {
  const abonament = d.rodzaj === "abonament";
  const okres = d.okres === "year" ? "year" : "month";
  const adresZamowienia = `${o.origin}/zamowienie/${d.zamowienieId}?token=${encodeURIComponent(o.token)}`;
  const metadane: Record<string, string> = {
    zamowienieId: d.zamowienieId,
    produktId: d.produktId,
    serwis: "e-kancelaria",
  };
  const p = new URLSearchParams({
    mode: abonament ? "subscription" : "payment",
    locale: "pl",
    "line_items[0][price_data][currency]": d.waluta,
    "line_items[0][price_data][unit_amount]": String(d.kwotaGr),
    "line_items[0][price_data][product_data][name]": `${d.nazwa}${abonament ? (okres === "year" ? " (abonament roczny)" : " (abonament miesięczny)") : ""} — e-kancelaria.app`,
    "line_items[0][quantity]": "1",
    success_url: adresZamowienia,
    cancel_url: `${adresZamowienia}&anulowano=1`,
    customer_email: d.email,
  });
  if (d.opis) p.set("line_items[0][price_data][product_data][description]", d.opis.slice(0, 500));
  if (abonament) p.set("line_items[0][price_data][recurring][interval]", okres);
  // Krótka sesja kasy abonamentu skraca blokadę zakupu dla adresu po porzuceniu płatności.
  if (typeof d.sesjaWygasaAt === "number" && Number.isInteger(d.sesjaWygasaAt)) p.set("expires_at", String(d.sesjaWygasaAt));
  for (const [k, v] of Object.entries(metadane)) {
    p.set(`metadata[${k}]`, v);
    // Zwroty, spory i odnowienia dotyczą płatności i subskrypcji, nie sesji.
    p.set(abonament ? `subscription_data[metadata][${k}]` : `payment_intent_data[metadata][${k}]`, v);
  }
  if (o.faktury) {
    p.set("tax_id_collection[enabled]", "true");
    if (!abonament) p.set("invoice_creation[enabled]", "true");
  }
  return p;
}
