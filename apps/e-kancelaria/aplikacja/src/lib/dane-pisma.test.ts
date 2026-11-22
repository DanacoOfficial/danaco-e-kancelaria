// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import {
  danePismaDoWyslania, formularzPusty, formularzZDanychPisma, peselPoprawny, PUSTY_FORMULARZ_DANYCH_PISMA,
  walidujFormularzDanychPisma, type FormularzDanePisma,
} from "./dane-pisma";

const PESEL = "44051401359";
const PELNY: FormularzDanePisma = {
  imieNazwisko: "Jan Kowalski", adres: "ul. Długa 5/7", kodPocztowy: "00-001", miejscowosc: "Warszawa", pesel: PESEL,
  przeciwnaNazwa: "Kredyt-Pol Sp. z o.o.", przeciwnaAdres: "ul. Prosta 1, 00-002 Warszawa", sygnatura: "VI Nc-e 1234567/26",
};

describe("dane do pisma: formularz kreatora i strony wyniku", () => {
  it("PESEL: suma kontrolna", () => {
    expect(peselPoprawny(PESEL)).toBe(true);
    expect(peselPoprawny("44051401358")).toBe(false);
    expect(peselPoprawny("abc")).toBe(false);
  });

  it("pusty formularz jest poprawny i daje null", () => {
    expect(walidujFormularzDanychPisma(PUSTY_FORMULARZ_DANYCH_PISMA)).toEqual({});
    expect(formularzPusty(PUSTY_FORMULARZ_DANYCH_PISMA)).toBe(true);
    expect(danePismaDoWyslania(PUSTY_FORMULARZ_DANYCH_PISMA)).toBeNull();
    expect(danePismaDoWyslania({ ...PUSTY_FORMULARZ_DANYCH_PISMA, imieNazwisko: "   " })).toBeNull();
  });

  it("pełny formularz przechodzi walidację i zamienia się w obiekt dla Workera", () => {
    expect(walidujFormularzDanychPisma(PELNY)).toEqual({});
    expect(danePismaDoWyslania(PELNY)).toEqual({
      klient: { imie_nazwisko: "Jan Kowalski", adres: "ul. Długa 5/7", kod_pocztowy: "00-001", miejscowosc: "Warszawa", pesel: PESEL },
      strona_przeciwna: { nazwa: "Kredyt-Pol Sp. z o.o.", adres: "ul. Prosta 1, 00-002 Warszawa" },
      sygnatura: "VI Nc-e 1234567/26",
    });
  });

  it("normalizuje spacje, kod bez myślnika i PESEL ze spacjami", () => {
    const d = danePismaDoWyslania({ ...PUSTY_FORMULARZ_DANYCH_PISMA, imieNazwisko: "  Jan   Kowalski ", kodPocztowy: "00001", pesel: "440514 01359" });
    expect(d).toEqual({ klient: { imie_nazwisko: "Jan Kowalski", kod_pocztowy: "00-001", pesel: PESEL } });
  });

  it.each<[Partial<FormularzDanePisma>, keyof FormularzDanePisma]>([
    [{ pesel: "44051401358" }, "pesel"],
    [{ kodPocztowy: "0-1" }, "kodPocztowy"],
    [{ miejscowosc: "1234" }, "miejscowosc"],
    [{ imieNazwisko: "Jan <b>" }, "imieNazwisko"],
    [{ imieNazwisko: "x".repeat(121) }, "imieNazwisko"],
    [{ przeciwnaNazwa: "[nazwa]" }, "przeciwnaNazwa"],
    [{ sygnatura: "bez cyfr" }, "sygnatura"],
  ])("odrzuca %j", (zmiana, pole) => {
    const bledy = walidujFormularzDanychPisma({ ...PUSTY_FORMULARZ_DANYCH_PISMA, ...zmiana });
    expect(Object.keys(bledy)).toEqual([pole]);
  });

  it("wraca z danych zapisanych przy sprawie do formularza", () => {
    const dane = danePismaDoWyslania(PELNY);
    expect(formularzZDanychPisma(dane)).toEqual(PELNY);
    expect(formularzZDanychPisma(null)).toEqual(PUSTY_FORMULARZ_DANYCH_PISMA);
  });
});
