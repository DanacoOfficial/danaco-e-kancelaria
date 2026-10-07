import { describe, it, expect } from "vitest";
import { zrodloRuchu } from "./zrodlo-ruchu";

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
