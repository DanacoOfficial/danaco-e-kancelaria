// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import {
  KLUCZ_SPRAWY, KLUCZ_STANU_FORMULARZA, kluczTresciSprawy, liczbaPlikowOdcisku, odciskTresci, odciskZPlikamiSprawy, trescBezZmian,
  zakonczSzkic,
} from "./szkic-sprawy";

const plik = { name: "nakaz.pdf", size: 1200, lastModified: 1, description: "" };
const baza = { categoryId: "pismo-sad", subtypeId: "nakaz", answers: { a: "opis", b: "" }, email: "Jan@Example.com ", pliki: [plik] };

describe("szkic sprawy w kreatorze (UI02)", () => {
  it("ta sama treść daje ten sam odcisk niezależnie od kolejności i wielkości liter e-maila", () => {
    const inny = { ...baza, answers: { b: "", a: " opis " }, email: "jan@example.com" };
    expect(trescBezZmian(odciskTresci(baza), odciskTresci(inny))).toBe(true);
  });

  it("zmiana opisu, kategorii albo usunięcie pliku wymaga nowej sprawy", () => {
    const zapis = odciskTresci(baza);
    expect(trescBezZmian(zapis, odciskTresci({ ...baza, answers: { a: "inny opis" } }))).toBe(false);
    expect(trescBezZmian(zapis, odciskTresci({ ...baza, categoryId: "rozwod" }))).toBe(false);
    expect(trescBezZmian(zapis, odciskTresci({ ...baza, pliki: [] }))).toBe(false);
    expect(trescBezZmian(null, zapis)).toBe(false);
  });

  it("zmiana wyboru plików z przestrzeni konta wymaga nowej sprawy; kolejność wyboru nie ma znaczenia", () => {
    const zKonta = odciskTresci({ ...baza, plikiKonta: ["k1", "k2"] });
    expect(trescBezZmian(zKonta, odciskTresci({ ...baza, plikiKonta: ["k2", "k1"] }))).toBe(true);
    expect(trescBezZmian(zKonta, odciskTresci({ ...baza, plikiKonta: ["k2"] }))).toBe(false);
    expect(trescBezZmian(odciskTresci(baza), odciskTresci({ ...baza, plikiKonta: [] }))).toBe(true);
  });

  it("powrót z kasy Stripe bez plików w formularzu wznawia sprawę z dokumentami zamiast zakładać nową bez nich", () => {
    const zapis = odciskTresci(baza);
    const poPowrocie = odciskTresci({ ...baza, pliki: [] });
    expect(trescBezZmian(zapis, poPowrocie)).toBe(false);
    expect(trescBezZmian(zapis, odciskZPlikamiSprawy(poPowrocie, zapis))).toBe(true);
    expect(liczbaPlikowOdcisku(zapis)).toBe(1);
    const zKonta = odciskTresci({ ...baza, plikiKonta: ["k1"] });
    expect(trescBezZmian(zKonta, odciskZPlikamiSprawy(odciskTresci({ ...baza, pliki: [], plikiKonta: ["k1"] }), zKonta))).toBe(true);
  });

  it("zmiana pakietu albo dodatków zmienia odcisk, kolejność dodatków nie", () => {
    const zapis = odciskTresci({ ...baza, plan: "basic", dodatki: ["lex-boost", "x"] });
    expect(trescBezZmian(zapis, odciskTresci({ ...baza, plan: "pro", dodatki: ["lex-boost", "x"] }))).toBe(false);
    expect(trescBezZmian(zapis, odciskTresci({ ...baza, plan: "basic", dodatki: ["lex-boost"] }))).toBe(false);
    expect(trescBezZmian(zapis, odciskTresci({ ...baza, plan: "basic", dodatki: ["x", "lex-boost"] }))).toBe(true);
  });

  it("odcisk z plikami konta jest stabilny po przeładowaniu (pliki konta przenoszone z zapisanej sprawy)", () => {
    const zapis = odciskTresci({ ...baza, pliki: [], plikiKonta: ["k1", "k2"], plan: "pro", dodatki: [] });
    const poPrzeladowaniu = odciskTresci({ ...baza, pliki: [], plikiKonta: [], plan: "pro", dodatki: [] });
    expect(trescBezZmian(zapis, poPrzeladowaniu)).toBe(false);
    expect(trescBezZmian(zapis, odciskZPlikamiSprawy(poPrzeladowaniu, zapis))).toBe(true);
    // zmiana pakietu po przeładowaniu nadal zakłada nową sprawę
    const innyPlan = odciskTresci({ ...baza, pliki: [], plikiKonta: [], plan: "basic", dodatki: [] });
    expect(trescBezZmian(zapis, odciskZPlikamiSprawy(innyPlan, zapis))).toBe(false);
  });

  it("odcisk z plikami sprawy nie maskuje innych zmian ani braku zapisanej sprawy", () => {
    const zapis = odciskTresci(baza);
    const zmieniony = odciskTresci({ ...baza, pliki: [], answers: { a: "inny opis" } });
    expect(trescBezZmian(zapis, odciskZPlikamiSprawy(zmieniony, zapis))).toBe(false);
    const bez = odciskTresci({ ...baza, pliki: [] });
    expect(odciskZPlikamiSprawy(bez, null)).toBe(bez);
    expect(odciskZPlikamiSprawy(bez, "nie-json")).toBe(bez);
    expect(liczbaPlikowOdcisku(odciskTresci({ ...baza, pliki: [] }))).toBe(0);
  });

  it("zakończenie szkicu czyści sprawę i formularz, ale nie token, i nie rusza innej sprawy", () => {
    const m = new Map<string, string>([
      [KLUCZ_SPRAWY, "s1"], [kluczTresciSprawy("s1"), "x"], [KLUCZ_STANU_FORMULARZA, "{}"], ["lexai_token_s1", "t"],
    ]);
    const magazyn = { getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => void m.delete(k) };
    zakonczSzkic(magazyn, "s2");
    expect(m.get(KLUCZ_SPRAWY)).toBe("s1");
    zakonczSzkic(magazyn, "s1");
    expect([...m.keys()]).toEqual(["lexai_token_s1"]);
  });
});

describe("pakiet a krok pisma w postępie analizy", () => {
  it("pismo tylko w pakietach z pismem, nieznany pakiet bez rozstrzygnięcia", async () => {
    const { pakietMaPismo } = await import("./szkic-sprawy");
    expect(pakietMaPismo("basic")).toBe(false);
    expect(pakietMaPismo("standard")).toBe(false);
    expect(pakietMaPismo("pro")).toBe(true);
    expect(pakietMaPismo("pakiet-sprawy")).toBe(true);
    expect(pakietMaPismo("konsultacja-ekspercka")).toBe(true);
    expect(pakietMaPismo("lex-boost")).toBeNull();
    expect(pakietMaPismo(null)).toBeNull();
  });
});

describe("lista pakietów z pismem a cennik", () => {
  it("każdy pakiet z cennika jest rozpoznany", async () => {
    const { pakietMaPismo } = await import("./szkic-sprawy");
    const { BASE_PLANS } = await import("@/data/plans");
    for (const p of BASE_PLANS) expect(pakietMaPismo(p.id), p.id).not.toBeNull();
    expect(pakietMaPismo("enterprise")).toBe(false);
  });
});
