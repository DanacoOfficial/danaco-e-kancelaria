// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect, beforeEach, vi } from "vitest";

// Tryb zaawansowany jest domyślny (decyzja właściciela z 12.10.2026): zmienna środowiskowa nie może go wyłączać.
vi.hoisted(() => {
  delete process.env.NEXT_PUBLIC_GOOGLE_ADS_TRYB;
});

import {
  TAG_TYLKO_PO_ZGODZIE, odczytajKoszyk, przekazStanSprawy, przekazZdarzenieKreatora, wyslijKonwersje, wywolaniaKonwersji, zapamietajKoszyk,
} from "./google-ads";

class Pamiec {
  private d = new Map<string, string>();
  getItem(k: string) { return this.d.get(k) ?? null; }
  setItem(k: string, v: string) { this.d.set(k, v); }
  removeItem(k: string) { this.d.delete(k); }
  get rozmiar() { return this.d.size; }
}

const GA4 = "G-TEST123";
const CELE = { ga4: GA4, ads: "AW-1", etykiety: { zgloszenie: "etZgl", koszyk: "etKosz", zakup: "etZakup", wynik: undefined } };
const BEZ_ZGODY = { analityczna: false, reklamowa: false };

let ciastka = "";
let gtag: ReturnType<typeof vi.fn>;
let local: Pamiec;
let session: Pamiec;

beforeEach(() => {
  ciastka = "";
  gtag = vi.fn();
  local = new Pamiec();
  session = new Pamiec();
  vi.stubGlobal("window", { gtag, localStorage: local, sessionStorage: session });
  vi.stubGlobal("document", { get cookie() { return ciastka; } });
});

describe("tryb zaawansowany (domyślny)", () => {
  it("jest domyślny", () => {
    expect(TAG_TYLKO_PO_ZGODZIE).toBe(false);
  });

  it("bez zgody oba kanały dostają zdarzenia: GA4 i Google Ads (pingi bez cookies)", () => {
    const w = wywolaniaKonwersji("zakup", { wartosc: 149, idTransakcji: "s1" }, BEZ_ZGODY, CELE);
    expect(w.map((x) => x.kanal)).toEqual(["ga4", "ads", "ads"]);
    expect(w[0].wywolanie[2]).toMatchObject({ send_to: GA4, value: 149, transaction_id: "s1" });
    expect(w[2].wywolanie[2]).toMatchObject({ send_to: "AW-1/etZakup" });
  });

  it("konwersje pośrednie (rozpoczęcie zgłoszenia, przejście do kasy) niosą swoje etykiety Ads", () => {
    const zgl = wywolaniaKonwersji("zgloszenie", {}, BEZ_ZGODY, CELE);
    expect(zgl.some((x) => x.wywolanie[2].send_to === "AW-1/etZgl")).toBe(true);
    const kosz = wywolaniaKonwersji("koszyk", { wartosc: 399, pakiet: "pro" }, BEZ_ZGODY, CELE);
    expect(kosz.some((x) => x.wywolanie[2].send_to === "AW-1/etKosz")).toBe(true);
  });

  it("bez zgody gtag dostaje konwersję, ale nic nie trafia do pamięci przeglądarki", () => {
    expect(wyslijKonwersje("wynik", { idTransakcji: "s2" })).toBe(true);
    expect(gtag).toHaveBeenCalled();
    expect(local.rozmiar).toBe(0);
    expect(session.rozmiar).toBe(0);
    // Na tej samej karcie to samo zdarzenie nie idzie drugi raz.
    gtag.mockClear();
    expect(wyslijKonwersje("wynik", { idTransakcji: "s2" })).toBe(false);
    expect(gtag).not.toHaveBeenCalled();
  });

  it("start zgłoszenia i przejście do kasy idą bez zgody, bez zapisu w przeglądarce", () => {
    przekazZdarzenieKreatora("category_selected", { categoryId: "rozwod" });
    przekazZdarzenieKreatora("checkout_redirect", { planId: "pro", totalZl: 399 });
    const nazwy = gtag.mock.calls.map((c) => c[1]);
    expect(nazwy).toContain("rozpoczecie_zgloszenia");
    expect(nazwy).toContain("begin_checkout");
    expect(local.rozmiar).toBe(0);
    expect(session.rozmiar).toBe(0);
  });

  it("koszyk nie jest zapisywany bez zgody; zakup po powrocie z płatności ma wartość netto pakietu z cennika", () => {
    zapamietajKoszyk("sprawa-1", "pro", 399);
    expect(odczytajKoszyk()).toBeNull();
    przekazStanSprawy("sprawa-1", "paid", "basic");
    const zakup = gtag.mock.calls.filter((c) => c[1] === "purchase");
    expect(zakup.length).toBeGreaterThan(0);
    expect(zakup[0][2]).toMatchObject({ value: 149, currency: "PLN", transaction_id: "sprawa-1" });
    expect(local.rozmiar).toBe(0);
  });

  it("bez zgody i bez znanego pakietu zakup nie idzie bez wartości", () => {
    przekazStanSprawy("sprawa-2", "completed", null);
    expect(gtag.mock.calls.some((c) => c[1] === "purchase")).toBe(false);
  });
});
