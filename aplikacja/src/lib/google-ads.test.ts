import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  adresZParametramiKlikniecia,
  parametryKlikniecia,
  przekazPlatnoscZamowienia,
  przekazStanZamowienia,
  zapamietajKoszyk,
  ID_GOOGLE_ADS,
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

let ciastka = "";
let gtag: ReturnType<typeof vi.fn>;

beforeEach(() => {
  ciastka = "cookie_consent=all";
  gtag = vi.fn();
  const okno = { gtag, localStorage: new Pamiec(), sessionStorage: new Pamiec() };
  vi.stubGlobal("window", okno);
  vi.stubGlobal("document", { get cookie() { return ciastka; } });
});

const ETYKIETY = { zgloszenie: undefined, koszyk: undefined, zakup: "AbCdEf123", wynik: undefined };

describe("identyfikator konta", () => {
  it("domyślnie to konto witryny, więc brak zmiennej środowiska nie wyłącza tagu", () => {
    expect(ID_GOOGLE_ADS_DOMYSLNY).toBe("AW-18428421445");
    expect(ID_GOOGLE_ADS).toMatch(/^AW-\d+$/);
  });
});

describe("wywolaniaKonwersji", () => {
  it("zakup niesie wartość, walutę, numer transakcji i pozycję, bez danych osobowych", () => {
    const [zdarzenie] = wywolaniaKonwersji("zakup", { wartosc: 399, idTransakcji: "c1", pakiet: "pro" }, "AW-1", ETYKIETY);
    expect(zdarzenie).toEqual(["event", "purchase", {
      value: 399, currency: "PLN", transaction_id: "c1",
      items: [{ item_id: "pro", item_name: "pro", price: 399, quantity: 1 }],
    }]);
  });

  it("z etykietą dodaje wywołanie conversion z send_to", () => {
    const w = wywolaniaKonwersji("zakup", { wartosc: 149, idTransakcji: "c2" }, "AW-1", ETYKIETY);
    expect(w).toHaveLength(2);
    expect(w[1]).toEqual(["event", "conversion", { send_to: "AW-1/AbCdEf123", value: 149, currency: "PLN", transaction_id: "c2" }]);
  });

  it("bez etykiety jest tylko zdarzenie nazwane", () => {
    expect(wywolaniaKonwersji("wynik", { idTransakcji: "c3" }, "AW-1", ETYKIETY)).toHaveLength(1);
  });

  it("pomija zerową i niepoprawną wartość", () => {
    const [z] = wywolaniaKonwersji("koszyk", { wartosc: 0 }, "AW-1", ETYKIETY);
    expect(z[2]).toEqual({});
    expect(wywolaniaKonwersji("koszyk", { wartosc: Number.NaN }, "AW-1", ETYKIETY)[0][2]).toEqual({});
  });
});

describe("wyslijKonwersje", () => {
  it("bez zgody reklamowej nic nie wysyła", () => {
    for (const c of ["", "cookie_consent=essential", "cookie_consent=analytics", "cookie_consent=none"]) {
      ciastka = c;
      expect(wyslijKonwersje("wynik", { idTransakcji: "x" })).toBe(false);
    }
    expect(gtag).not.toHaveBeenCalled();
  });

  it("przy zgodzie wysyła raz na numer transakcji", () => {
    expect(wyslijKonwersje("wynik", { idTransakcji: "sprawa-1" })).toBe(true);
    expect(wyslijKonwersje("wynik", { idTransakcji: "sprawa-1" })).toBe(false);
    expect(wyslijKonwersje("wynik", { idTransakcji: "sprawa-2" })).toBe(true);
    expect(gtag).toHaveBeenCalledTimes(2);
  });

  it("bez załadowanego gtag zwraca false i nie rzuca", () => {
    vi.stubGlobal("window", { localStorage: new Pamiec(), sessionStorage: new Pamiec() });
    expect(wyslijKonwersje("wynik", { idTransakcji: "z" })).toBe(false);
  });
});

describe("zdarzenia kreatora", () => {
  it("start zgłoszenia liczy się raz na sesję", () => {
    przekazZdarzenieKreatora("category_selected", { categoryId: "rozwod" });
    przekazZdarzenieKreatora("category_selected", { categoryId: "spadek" });
    expect(gtag.mock.calls.filter((c) => c[1] === "rozpoczecie_zgloszenia")).toHaveLength(1);
  });

  it("przejście do płatności wysyła begin_checkout z wartością, a koszyk wiąże kwotę ze sprawą", () => {
    zapamietajKoszyk("sprawa-1", "pro", 399);
    przekazZdarzenieKreatora("checkout_redirect", { planId: "pro", totalZl: 399 });
    expect(odczytajKoszyk()).toEqual({ pakiet: "pro", kwotaZl: 399, idSprawy: "sprawa-1" });
    const wywolanie = gtag.mock.calls.find((c) => c[1] === "begin_checkout");
    expect(wywolanie?.[2]).toMatchObject({ value: 399, currency: "PLN" });
  });

  it("bez zgody reklamowej kreator nie zapisuje identyfikatora sesji w sessionStorage", () => {
    ciastka = "cookie_consent=analytics";
    przekazZdarzenieKreatora("category_selected", { categoryId: "rozwod" });
    const okno = window as unknown as { sessionStorage: Pamiec };
    expect(okno.sessionStorage.getItem("ek_sesja_ads")).toBeNull();
  });

  it("inne zdarzenia i brak zgody nie dają konwersji", () => {
    przekazZdarzenieKreatora("form_error", { krok: 1 });
    ciastka = "cookie_consent=analytics";
    przekazZdarzenieKreatora("category_selected", {});
    expect(gtag).not.toHaveBeenCalled();
  });
});

describe("przekazStanSprawy", () => {
  it("zakup tylko po potwierdzeniu płatności i raz, wynik po ukończeniu", () => {
    zapamietajKoszyk("sprawa-9", "basic", 149);
    przekazZdarzenieKreatora("checkout_redirect", { planId: "basic", totalZl: 149 });
    gtag.mockClear();

    przekazStanSprawy("sprawa-9", "pending");
    expect(gtag).not.toHaveBeenCalled();

    przekazStanSprawy("sprawa-9", "analyzing");
    przekazStanSprawy("sprawa-9", "analyzing");
    expect(gtag.mock.calls.filter((c) => c[1] === "purchase")).toHaveLength(1);
    expect(gtag.mock.calls.find((c) => c[1] === "purchase")?.[2]).toMatchObject({ value: 149, transaction_id: "sprawa-9" });

    przekazStanSprawy("sprawa-9", "completed");
    przekazStanSprawy("sprawa-9", "completed");
    expect(gtag.mock.calls.filter((c) => c[1] === "purchase")).toHaveLength(1);
    expect(gtag.mock.calls.filter((c) => c[1] === "wynik_wyswietlony")).toHaveLength(1);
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
    expect(gtag.mock.calls.filter((c) => c[1] === "purchase")).toHaveLength(1);
    expect(odczytajKoszyk()).toBeNull();
  });

  it("koszyk bez zgody reklamowej nie jest zapisywany", () => {
    ciastka = "cookie_consent=analytics";
    zapamietajKoszyk("sprawa-12", "pro", 399);
    expect(odczytajKoszyk()).toBeNull();
  });

  it("błąd analizy i nieznane statusy nie dają konwersji", () => {
    przekazStanSprawy("sprawa-11", "error");
    przekazStanSprawy("", "completed");
    expect(gtag).not.toHaveBeenCalled();
  });
});

describe("zamówienia produktów", () => {
  it("zakup po statusie oplacone, z kwotą i walutą zamówienia, raz na zamówienie", () => {
    przekazStanZamowienia("z1", "oczekuje", "pakiet-vip", 129900, "pln");
    expect(gtag).not.toHaveBeenCalled();
    przekazStanZamowienia("z1", "oplacone", "pakiet-vip", 129900, "pln");
    przekazStanZamowienia("z1", "oplacone", "pakiet-vip", 129900, "pln");
    const zakupy = gtag.mock.calls.filter((c) => c[1] === "purchase");
    expect(zakupy).toHaveLength(1);
    expect(zakupy[0][2]).toMatchObject({ value: 1299, currency: "PLN", transaction_id: "zamowienie-z1" });
  });

  it("waluta EUR i przejście do płatności jako begin_checkout", () => {
    przekazPlatnoscZamowienia("z2", "lexarena", 4900, "eur");
    przekazPlatnoscZamowienia("z2", "lexarena", 4900, "eur");
    const koszyk = gtag.mock.calls.filter((c) => c[1] === "begin_checkout");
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
