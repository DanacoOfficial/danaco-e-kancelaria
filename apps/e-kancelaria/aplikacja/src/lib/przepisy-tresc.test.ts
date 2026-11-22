// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { dataPolska, dopelniaczSadu, kartaOrzeczenia, liczebnik, schematFaq, zbudujTrescArtykulu } from "./przepisy-tresc";
import type { OrzeczenieArtykulu } from "@/data/przepisy-zrodla/typ";

const orzeczenie: OrzeczenieArtykulu = {
  tekst: "Odpowiedzialność z art. 415 k.c. wymaga wykazania winy sprawcy oraz szkody.",
  zrodlo: { organ: "Sąd Apelacyjny w Szczecinie", rodzaj: "wyrok", sygnatura: "III APa 1/24", data: "2024-07-31", url: "/orzeczenia/899274", idLex: "0000899274" },
  sadTyp: "SA",
  tezaRodzaj: "wyprowadzona",
  dataPotwierdzona: true,
  wiodace: { orzeczenWLinii: 443, ugruntowana: true },
  powolan: 1,
  sprawdzono: { dnia: "2026-10-07", wiernosc: "WIERNY_PO_ID", sygnaturaWTekscie: true },
};

describe("formatowanie", () => {
  it("daty po polsku i liczebniki", () => {
    expect(dataPolska("2025-08-28")).toBe("28 sierpnia 2025 r.");
    expect(dataPolska(null)).toBe("");
    expect([1, 2, 5, 12, 22, 112].map((n) => liczebnik(n, ["orzeczenie", "orzeczenia", "orzeczeń"]))).toEqual([
      "orzeczenie", "orzeczenia", "orzeczeń", "orzeczeń", "orzeczenia", "orzeczeń",
    ]);
  });

  it("dopełniacz nazw sądów", () => {
    expect(dopelniaczSadu("Sąd Najwyższy")).toBe("Sądu Najwyższego");
    expect(dopelniaczSadu("Sąd Apelacyjny w Krakowie")).toBe("Sądu Apelacyjnego w Krakowie");
    expect(dopelniaczSadu("Naczelny Sąd Administracyjny")).toBe("Naczelnego Sądu Administracyjnego");
  });
});

describe("karta orzeczenia", () => {
  it("składa nagłówek, opis tezy i autorytet", () => {
    const k = kartaOrzeczenia(orzeczenie);
    expect(k.naglowek).toBe("Wyrok Sądu Apelacyjnego w Szczecinie z 31 lipca 2024 r., III APa 1/24");
    expect(k.rodzajTezy).toContain("wyprowadzona z uzasadnienia");
    expect(k.autorytet).toContain("443 orzeczenia");
    expect(k.adres).toBe("/orzeczenia/899274");
  });

  it("gdy data nie jest potwierdzona, podaje sam rok", () => {
    const k = kartaOrzeczenia({ ...orzeczenie, dataPotwierdzona: false });
    expect(k.naglowek).toBe("Wyrok Sądu Apelacyjnego w Szczecinie z 2024 r., III APa 1/24");
  });
});

describe("treść bez danych", () => {
  it("strona bez orzeczeń i bez komentarza dalej ma tytuł, opis i uczciwą informację o braku orzecznictwa", () => {
    const t = zbudujTrescArtykulu({ skrot: "KC", numerCzytelny: "1000", nazwaDopelniacz: "Kodeksu cywilnego" });
    expect(t.tytul).toBe("Art. 1000 KC");
    expect(t.orzecznictwo).toEqual([]);
    expect(t.orzecznictwoWstep).toContain("nie przypisuje");
    expect(t.pytania).toEqual([]);
    expect(schematFaq(t.pytania).mainEntity).toEqual([]);
  });
});
