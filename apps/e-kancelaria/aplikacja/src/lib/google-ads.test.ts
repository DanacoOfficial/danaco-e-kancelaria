// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect, beforeEach, vi } from "vitest";

// Ten plik sprawdza tryb podstawowy (gtag i pomiar dopiero po zgodzie); tryb zaawansowany (domyślny) — google-ads-bez-zgody.test.ts.
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_GOOGLE_ADS_TRYB = "podstawowy";
});

import {
  adresZParametramiKlikniecia,
  parametryKlikniecia,
  przekazPlatnoscZamowienia,
  przekazStanZamowienia,
  zapamietajKoszyk,
  ID_GOOGLE_ADS,
  ID_GA4_SAMODZIELNY,
  ID_GOOGLE_ADS_DOMYSLNY,
  odczytajKoszyk,
  przekazStanSprawy,
  przekazZdarzenieKreatora,
  wyslijKonwersje,
  wywolaniaKonwersji,
} from "./google-ads";

class Pamiec {
  private d = new Map<string, string>();
  getItem(k: string) { return this.d.get(k) ?? null; }
  setItem(k: string, v: string) { this.d.set(k, v); }
  removeItem(k: string) { this.d.delete(k); }
}

const GA4 = "G-TEST123";
let ciastka = "";
let gtag: ReturnType<typeof vi.fn>;

beforeEach(() => {
  ciastka = "cookie_consent=all";
  gtag = vi.fn();
  vi.stubEnv("NEXT_PUBLIC_GA_MEASUREMENT_ID", GA4);
  const okno = { gtag, localStorage: new Pamiec(), sessionStorage: new Pamiec() };
  vi.stubGlobal("window", okno);
  vi.stubGlobal("document", { get cookie() { return ciastka; } });
});

const CELE = { ga4: GA4, ads: "AW-1", etykiety: { zgloszenie: undefined, koszyk: undefined, zakup: "AbCdEf123", wynik: undefined } };
const WSZYSTKIE = { analityczna: true, reklamowa: true };
const ANALITYCZNA = { analityczna: true, reklamowa: false };

// GA4 połączone z Ads przy zgodzie „all”, samodzielny strumień przy samej zgodzie analitycznej.
const doGa4 = () => gtag.mock.calls.filter((c) => c[2]?.send_to === GA4 || c[2]?.send_to === ID_GA4_SAMODZIELNY);
const doAds = () => gtag.mock.calls.filter((c) => String(c[2]?.send_to ?? "").startsWith(ID_GOOGLE_ADS));

describe("identyfikator konta", () => {
  it("domyślnie to konto witryny, więc brak zmiennej środowiska nie wyłącza tagu", () => {
    expect(ID_GOOGLE_ADS_DOMYSLNY).toBe("AW-18428421445");
    expect(ID_GOOGLE_ADS).toMatch(/^AW-\d+$/);
  });
});

describe("wywolaniaKonwersji", () => {
  it("zakup niesie wartość, walutę, numer transakcji i pozycję, bez danych osobowych", () => {
    const [ga4] = wywolaniaKonwersji("zakup", { wartosc: 399, idTransakcji: "c1", pakiet: "pro" }, ANALITYCZNA, CELE);
    expect(ga4).toEqual({ kanal: "ga4", wywolanie: ["event", "purchase", {
      value: 399, currency: "PLN", transaction_id: "c1", send_to: GA4,
      items: [{ item_id: "pro", item_name: "pro", price: 399, quantity: 1 }],
    }] });
  });

  it("zgoda reklamowa dodaje zdarzenie i konwersję z etykietą do Google Ads", () => {
    const w = wywolaniaKonwersji("zakup", { wartosc: 149, idTransakcji: "c2" }, WSZYSTKIE, CELE);
    expect(w.map((x) => x.kanal)).toEqual(["ga4", "ads", "ads"]);
    expect(w[2].wywolanie).toEqual(["event", "conversion", { send_to: "AW-1/AbCdEf123", value: 149, currency: "PLN", transaction_id: "c2" }]);
  });

  it("sama zgoda analityczna: tylko GA4, bez Google Ads", () => {
    expect(wywolaniaKonwersji("zakup", { wartosc: 149 }, ANALITYCZNA, CELE).map((x) => x.kanal)).toEqual(["ga4"]);
  });

  it("samodzielny strumień GA4 tylko bez zgody reklamowej (tag Ads nie działa)", () => {
    const cele = { ...CELE, ga4Samodzielny: "G-SAMODZIELNY1" };
    expect(wywolaniaKonwersji("zakup", { wartosc: 149 }, ANALITYCZNA, cele)[0].wywolanie[2].send_to).toBe("G-SAMODZIELNY1");
    expect(wywolaniaKonwersji("zakup", { wartosc: 149 }, WSZYSTKIE, cele)[0].wywolanie[2].send_to).toBe(GA4);
  });

  it("bez identyfikatora GA4 zgoda analityczna nie wysyła nic", () => {
    expect(wywolaniaKonwersji("wynik", {}, ANALITYCZNA, { ...CELE, ga4: "" })).toEqual([]);
  });

  it("pomija zerową i niepoprawną wartość", () => {
    const [z] = wywolaniaKonwersji("koszyk", { wartosc: 0 }, ANALITYCZNA, CELE);
    expect(z.wywolanie[2]).toEqual({ send_to: GA4 });
    expect(wywolaniaKonwersji("koszyk", { wartosc: Number.NaN }, ANALITYCZNA, CELE)[0].wywolanie[2]).toEqual({ send_to: GA4 });
  });
});

describe("cztery warianty zgody (SALES-04)", () => {
  const przebieg = () => {
    zapamietajKoszyk("sprawa-1", "pro", 399);
    przekazZdarzenieKreatora("category_selected", { categoryId: "rozwod" });
    przekazZdarzenieKreatora("checkout_redirect", { planId: "pro", totalZl: 399 });
    przekazStanSprawy("sprawa-1", "paid");
    przekazStanSprawy("sprawa-1", "completed");
  };

  for (const wariant of ["", "cookie_consent=essential"]) {
    it(`${wariant || "brak zgody"}: nic do Google i nic w pamięci przeglądarki`, () => {
      ciastka = wariant;
      przebieg();
      expect(gtag).not.toHaveBeenCalled();
      const okno = window as unknown as { localStorage: Pamiec; sessionStorage: Pamiec };
      expect(okno.localStorage.getItem("ek_koszyk_ads")).toBeNull();
      expect(okno.sessionStorage.getItem("ek_sesja_ads")).toBeNull();
    });
  }

  it("analytics: begin_checkout i purchase do GA4 z wartością, nic do Google Ads", () => {
    ciastka = "cookie_consent=analytics";
    przebieg();
    expect(doAds()).toEqual([]);
    const nazwy = doGa4().map((c) => c[1]);
    expect(nazwy).toEqual(["rozpoczecie_zgloszenia", "begin_checkout", "purchase", "wynik_wyswietlony"]);
    expect(doGa4().find((c) => c[1] === "purchase")?.[2]).toMatchObject({ value: 399, currency: "PLN", transaction_id: "sprawa-1" });
  });

  it("all: GA4 i Google Ads, każde zdarzenie raz", () => {
    przebieg();
    przekazStanSprawy("sprawa-1", "completed");
    expect(doGa4().filter((c) => c[1] === "purchase")).toHaveLength(1);
    expect(doAds().filter((c) => c[1] === "purchase")).toHaveLength(1);
    expect(doGa4().filter((c) => c[1] === "wynik_wyswietlony")).toHaveLength(1);
  });

  it("zgoda reklamowa dana po zakupie: Ads dostaje brakujący zakup, GA4 nie dostaje go drugi raz", () => {
    ciastka = "cookie_consent=analytics";
    przebieg();
    ciastka = "cookie_consent=all";
    przekazStanSprawy("sprawa-1", "completed");
    expect(doGa4().filter((c) => c[1] === "purchase")).toHaveLength(1);
    expect(doAds().filter((c) => c[1] === "purchase")).toHaveLength(1);
    expect(doAds().find((c) => c[1] === "purchase")?.[2]).toMatchObject({ value: 399 });
    expect(odczytajKoszyk()).toBeNull();
  });

  it("wpis sprzed rozdzielenia kanałów blokuje ponowne wysłanie w obu", () => {
    const okno = window as unknown as { localStorage: Pamiec };
    okno.localStorage.setItem("ek_konwersje_ads", JSON.stringify({ "wynik:stara": Date.now() }));
    expect(wyslijKonwersje("wynik", { idTransakcji: "stara" })).toBe(false);
    expect(gtag).not.toHaveBeenCalled();
  });
});

describe("wyslijKonwersje", () => {
  it("bez załadowanego gtag zwraca false i nie rzuca", () => {
    vi.stubGlobal("window", { localStorage: new Pamiec(), sessionStorage: new Pamiec() });
    expect(wyslijKonwersje("wynik", { idTransakcji: "z" })).toBe(false);
  });

  it("raz na numer transakcji", () => {
    expect(wyslijKonwersje("wynik", { idTransakcji: "sprawa-1" })).toBe(true);
    expect(wyslijKonwersje("wynik", { idTransakcji: "sprawa-1" })).toBe(false);
    expect(wyslijKonwersje("wynik", { idTransakcji: "sprawa-2" })).toBe(true);
  });
});

describe("zdarzenia kreatora i stan sprawy", () => {
  it("start zgłoszenia liczy się raz na sesję", () => {
    przekazZdarzenieKreatora("category_selected", { categoryId: "rozwod" });
    przekazZdarzenieKreatora("category_selected", { categoryId: "spadek" });
    expect(doGa4().filter((c) => c[1] === "rozpoczecie_zgloszenia")).toHaveLength(1);
  });

  it("bez zapamiętanego koszyka (inna przeglądarka) nie wysyła zakupu bez wartości", () => {
    przekazStanSprawy("sprawa-10", "completed");
    expect(gtag.mock.calls.some((c) => c[1] === "purchase")).toBe(false);
    expect(gtag.mock.calls.some((c) => c[1] === "wynik_wyswietlony")).toBe(true);
  });

  it("koszyk innej sprawy (np. sprawa demo otwarta później) nie daje zakupu", () => {
    zapamietajKoszyk("sprawa-oplacona", "pro", 399);
    przekazStanSprawy("sprawa-demo", "completed");
    expect(gtag.mock.calls.some((c) => c[1] === "purchase")).toBe(false);
    przekazStanSprawy("sprawa-oplacona", "paid");
    expect(doAds().filter((c) => c[1] === "purchase")).toHaveLength(1);
    expect(odczytajKoszyk()).toBeNull();
  });

  it("inne zdarzenia, błąd analizy i nieznane statusy nie dają konwersji", () => {
    przekazZdarzenieKreatora("form_error", { krok: 1 });
    przekazStanSprawy("sprawa-11", "error");
    przekazStanSprawy("", "completed");
    expect(gtag).not.toHaveBeenCalled();
  });
});

describe("zamówienia produktów", () => {
  it("zakup po statusie oplacone, z kwotą i walutą zamówienia, raz na zamówienie w każdym kanale", () => {
    przekazStanZamowienia("z1", "oczekuje", "pakiet-vip", 129900, "pln");
    expect(gtag).not.toHaveBeenCalled();
    przekazStanZamowienia("z1", "oplacone", "pakiet-vip", 129900, "pln");
    przekazStanZamowienia("z1", "oplacone", "pakiet-vip", 129900, "pln");
    for (const kanal of [doGa4(), doAds()]) {
      const zakupy = kanal.filter((c) => c[1] === "purchase");
      expect(zakupy).toHaveLength(1);
      expect(zakupy[0][2]).toMatchObject({ value: 1299, currency: "PLN", transaction_id: "zamowienie-z1" });
    }
  });

  it("waluta EUR i przejście do płatności jako begin_checkout", () => {
    przekazPlatnoscZamowienia("z2", "lexarena", 4900, "eur");
    przekazPlatnoscZamowienia("z2", "lexarena", 4900, "eur");
    const koszyk = doGa4().filter((c) => c[1] === "begin_checkout");
    expect(koszyk).toHaveLength(1);
    expect(koszyk[0][2]).toMatchObject({ value: 49, currency: "EUR" });
  });
});

describe("parametry kliknięcia reklamy", () => {
  it("wyciąga tylko parametry kliknięcia, gdy jest identyfikator kliknięcia", () => {
    expect(parametryKlikniecia("https://e-kancelaria.app/?gclid=Abc_1&gad_source=1&utm_x=y")).toBe("gclid=Abc_1&gad_source=1");
    expect(parametryKlikniecia("https://e-kancelaria.app/?gad_source=1")).toBe("");
    expect(parametryKlikniecia("https://e-kancelaria.app/cennik")).toBe("");
  });

  it("dopisuje parametry do adresu bez gclid i nie zmienia adresu, który go ma", () => {
    expect(adresZParametramiKlikniecia("https://e-kancelaria.app/zgloszenie?topic=rozwod", "gclid=Abc"))
      .toBe("https://e-kancelaria.app/zgloszenie?topic=rozwod&gclid=Abc");
    expect(adresZParametramiKlikniecia("https://e-kancelaria.app/?gclid=X", "gclid=Abc")).toBe("https://e-kancelaria.app/?gclid=X");
    expect(adresZParametramiKlikniecia("https://e-kancelaria.app/cennik", "")).toBe("https://e-kancelaria.app/cennik");
  });
});
