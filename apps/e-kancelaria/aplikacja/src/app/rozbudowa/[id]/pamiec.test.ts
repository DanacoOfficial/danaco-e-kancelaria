// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import {
  kluczDokupienia, odczytajDokupienie, odczytajToken, zapiszDokupienie, zapiszToken,
} from "./pamiec";

function magazyn() {
  const dane = new Map<string, string>();
  return {
    getItem: (k: string) => dane.get(k) ?? null,
    setItem: (k: string, v: string) => void dane.set(k, v),
    removeItem: (k: string) => void dane.delete(k),
  };
}

const NOWA = { caseId: "c1", accessToken: "t".repeat(64), kategoria: "windykacja", email: "a@b.pl", kwota: 9900 };

describe("pamięć rozbudowy", () => {
  it("odtwarza sprawę dokupienia po przeładowaniu, więc nie powstaje druga", () => {
    const m = magazyn();
    zapiszDokupienie("rodzic", "lex-boost", NOWA, m);
    expect(odczytajDokupienie("rodzic", "lex-boost", m)).toEqual(NOWA);
  });

  it("zmiana wyboru produktu nie używa sprawy innego rodzaju", () => {
    const m = magazyn();
    zapiszDokupienie("rodzic", "lex-boost", NOWA, m);
    expect(odczytajDokupienie("rodzic", "rozbudowa-analizy", m)).toBeNull();
    expect(kluczDokupienia("rodzic", "lex-boost")).not.toBe(kluczDokupienia("rodzic", "rozbudowa-analizy"));
  });

  it("token rodzica zapisuje się i wraca przy braku ?token", () => {
    const m = magazyn();
    zapiszToken("rodzic", "abc", m);
    expect(odczytajToken("rodzic", m)).toBe("abc");
    expect(odczytajToken("inny", m)).toBe("");
  });

  it("uszkodzony zapis albo wyjątek storage nie przerywa działania", () => {
    const m = magazyn();
    m.setItem(kluczDokupienia("r", "x"), "{nie-json");
    expect(odczytajDokupienie("r", "x", m)).toBeNull();
    m.setItem(kluczDokupienia("r", "y"), JSON.stringify({ caseId: 5 }));
    expect(odczytajDokupienie("r", "y", m)).toBeNull();
    const zepsuty = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); }, removeItem: () => {} };
    expect(odczytajToken("r", zepsuty)).toBe("");
    expect(() => zapiszToken("r", "t", zepsuty)).not.toThrow();
    expect(odczytajDokupienie("r", "x", zepsuty)).toBeNull();
  });
});
