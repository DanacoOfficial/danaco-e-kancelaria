// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import { KLUCZ_ZRODLA, utrwalZrodlo, zapamietajWejscie, zrodloRuchu, zrodloZapisane } from "./zrodlo-ruchu";

describe("zrodloRuchu", () => {
  it("rozpoznaje kliknięcie reklamy po gclid i bierze numer kampanii", () => {
    expect(zrodloRuchu("/?gad_source=1&gad_campaignid=24213331895&gclid=Cj0KCQ", "https://www.google.com/"))
      .toEqual({ kanal: "ads", zrodlo: "google", kampania: "24213331895" });
  });

  it("nie przenosi identyfikatora kliknięcia", () => {
    const wynik = JSON.stringify(zrodloRuchu("/?gclid=TajnyIdentyfikator123", ""));
    expect(wynik).not.toContain("TajnyIdentyfikator123");
  });

  it("utm_medium=cpc to reklama", () => {
    expect(zrodloRuchu("/porady?utm_source=bing&utm_medium=cpc&utm_campaign=Nakaz-Zaplaty", "").kanal).toBe("ads");
  });

  it("inne utm to kampania", () => {
    expect(zrodloRuchu("/?utm_source=newsletter&utm_campaign=pazdziernik", "")).toEqual({ kanal: "kampania", zrodlo: "newsletter", kampania: "pazdziernik" });
  });

  it("wyszukiwarka to ruch organiczny", () => {
    expect(zrodloRuchu("/rozwod/krakow", "https://www.google.com/")).toEqual({ kanal: "organic", zrodlo: "google.com" });
  });

  it("własna domena i brak odsyłacza to wejście bezpośrednie", () => {
    expect(zrodloRuchu("/", "")).toEqual({ kanal: "bezposrednio" });
    expect(zrodloRuchu("/", "https://e-kancelaria.app/uslugi")).toEqual({ kanal: "bezposrednio" });
  });

  it("obcy serwis to odsyłacz", () => {
    expect(zrodloRuchu("/", "https://forum.example.pl/watek?id=1")).toEqual({ kanal: "odsylacz", zrodlo: "forum.example.pl" });
  });
});

describe("źródło wejścia w sesji (SALES-06)", () => {
  class Pamiec {
    d = new Map<string, string>();
    getItem(k: string) { return this.d.get(k) ?? null; }
    setItem(k: string, v: string) { this.d.set(k, v); }
  }

  it("UTM ze strony wejścia /cennik przetrwa przejście wewnętrzne i zgodę daną później", () => {
    const pamiec = new Pamiec();
    zapamietajWejscie("https://e-kancelaria.app/cennik?utm_source=newsletter&utm_campaign=pazdziernik", "");
    expect(pamiec.getItem(KLUCZ_ZRODLA)).toBeNull();
    utrwalZrodlo(pamiec);
    expect(zrodloZapisane(pamiec)).toEqual({ kanal: "kampania", zrodlo: "newsletter", kampania: "pazdziernik" });
  });

  it("powrót z płatności i wejście bezpośrednie nie nadpisują źródła; nowa reklama nadpisuje", () => {
    const pamiec = new Pamiec();
    zapamietajWejscie("https://e-kancelaria.app/?gclid=Abc&gad_campaignid=123", "https://www.google.com/");
    utrwalZrodlo(pamiec);
    zapamietajWejscie("https://e-kancelaria.app/wynik/1", "https://checkout.stripe.com/");
    utrwalZrodlo(pamiec);
    zapamietajWejscie("https://e-kancelaria.app/zgloszenie", "https://e-kancelaria.app/cennik");
    utrwalZrodlo(pamiec);
    expect(zrodloZapisane(pamiec)).toEqual({ kanal: "ads", zrodlo: "google", kampania: "123" });
    zapamietajWejscie("https://e-kancelaria.app/?utm_source=facebook&utm_campaign=grupa", "");
    utrwalZrodlo(pamiec);
    expect(zrodloZapisane(pamiec)?.zrodlo).toBe("facebook");
  });

  it("bez pamięci sesji nie rzuca", () => {
    expect(() => utrwalZrodlo(null)).not.toThrow();
    expect(zrodloZapisane(null)).toBeNull();
  });
});
