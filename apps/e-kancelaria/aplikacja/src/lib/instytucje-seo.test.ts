// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import { LIMIT_TYTULU, adresSkrytkiEpuap, tytulJednostki } from "./instytucje-seo";

const KOMORNIK = {
  nazwa: "Komornik Sądowy przy Sądzie Rejonowym Poznań-Nowe Miasto i Wilda w Poznaniu Ewelina Chwalisz-Rojewska Kancelaria Komornicza nr XIX w Poznaniu",
  rodzaj: "kancelaria_komornicza",
  miejscowosc: "Poznań",
  komornik: { imie_nazwisko: "Ewelina Chwalisz-Rojewska", numer_kancelarii: "XIX" },
};

describe("tytuł strony jednostki", () => {
  it("komornik: imię i nazwisko, miasto i numer kancelarii, gdy mieszczą się w 60 znakach", () => {
    expect(tytulJednostki(KOMORNIK)).toBe("Komornik Ewelina Chwalisz-Rojewska — Poznań");
    const krotki = { ...KOMORNIK, komornik: { imie_nazwisko: "Jan Nowak", numer_kancelarii: "X" } };
    expect(tytulJednostki(krotki)).toBe("Komornik Jan Nowak, Poznań — kancelaria nr X");
  });

  it("zawsze najwyżej 60 znaków", () => {
    const dlugi = { ...KOMORNIK, komornik: { imie_nazwisko: "Anna Maria Bardzo-Długonazwiskowa-Kowalska", numer_kancelarii: "XXVIII" } };
    expect(tytulJednostki(dlugi).length).toBeLessThanOrEqual(LIMIT_TYTULU);
    const sad = { nazwa: "Sąd Rejonowy dla Warszawy-Śródmieścia w Warszawie XVI Wydział Ksiąg Wieczystych i Rejestru Zastawów", rodzaj: "sad" };
    expect(tytulJednostki(sad).length).toBeLessThanOrEqual(LIMIT_TYTULU);
    expect(tytulJednostki(sad).endsWith("…")).toBe(true);
  });

  it("krótka nazwa bez zmian", () => {
    expect(tytulJednostki({ nazwa: "Sąd Okręgowy w Gdańsku", rodzaj: "sad" })).toBe("Sąd Okręgowy w Gdańsku");
  });
});

describe("adres skrytki ePUAP", () => {
  it("bez wiodącego ukośnika", () => {
    expect(adresSkrytkiEpuap("/KS_Ewelina_Chwalisz/ezbiegi")).toBe("KS_Ewelina_Chwalisz/ezbiegi");
    expect(adresSkrytkiEpuap("//SRWK/SkrytkaESP")).toBe("SRWK/SkrytkaESP");
    expect(adresSkrytkiEpuap(" ")).toBeNull();
    expect(adresSkrytkiEpuap(null)).toBeNull();
  });
});
