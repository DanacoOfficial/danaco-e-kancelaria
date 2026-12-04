// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { MAKS_ROZMIAR_PLIKU, wybierzPlikiZgloszenia } from "./pliki-zgloszenia";

const MB = 1024 * 1024;
const plik = (nazwa: string, typ: string, rozmiar = 1024) =>
  new File([new Uint8Array(rozmiar)], nazwa, { type: typ });

describe("wybierzPlikiZgloszenia — limity Workera dla dokumentów sprawy", () => {
  it("przyjmuje PDF, JPG, PNG, DOC i DOCX", () => {
    const { przyjete, bledy } = wybierzPlikiZgloszenia([], [
      plik("a.pdf", "application/pdf"),
      plik("b.jpg", "image/jpeg"),
      plik("c.png", "image/png"),
      plik("d.doc", "application/msword"),
      plik("e.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    ]);
    expect(przyjete.map((p) => p.name)).toEqual(["a.pdf", "b.jpg", "c.png", "d.doc", "e.docx"]);
    expect(bledy).toEqual([]);
  });

  it("przyjmuje plik tekstowy TXT (rozpoznanie L-3)", () => {
    const { przyjete, bledy } = wybierzPlikiZgloszenia([], [plik("notatka.txt", "text/plain"), plik("pismo.pdf", "application/pdf")]);
    expect(przyjete.map((p) => p.name)).toEqual(["notatka.txt", "pismo.pdf"]);
    expect(bledy).toEqual([]);
  });

  it("odrzuca archiwum ZIP z komunikatem wskazującym plik", () => {
    const { przyjete, bledy } = wybierzPlikiZgloszenia([], [plik("akta.zip", "application/zip"), plik("pismo.pdf", "application/pdf")]);
    expect(przyjete.map((p) => p.name)).toEqual(["pismo.pdf"]);
    expect(bledy).toEqual(["Nieobsługiwany format: akta.zip"]);
  });

  it("odrzuca plik powyżej 20 MB", () => {
    const { przyjete, bledy } = wybierzPlikiZgloszenia([], [plik("skan.pdf", "application/pdf", MAKS_ROZMIAR_PLIKU + 1)]);
    expect(przyjete).toEqual([]);
    expect(bledy[0]).toContain("skan.pdf");
  });

  it("nie ogranicza liczby plików ani łącznego rozmiaru, tylko format i 20 MB na plik", () => {
    const dolaczone = Array.from({ length: 12 }, () => ({ size: 19 * MB }));
    const { przyjete, bledy } = wybierzPlikiZgloszenia(dolaczone, [plik("a.pdf", "application/pdf", 4 * MB), plik("b.pdf", "application/pdf", MB)]);
    expect(przyjete.map((p) => p.name)).toEqual(["a.pdf", "b.pdf"]);
    expect(bledy).toEqual([]);
  });
});

describe("pliki bez typu z przeglądarki (KONW-18)", () => {
  it("PDF z type '' przechodzi walidację i dostaje typ z rozszerzenia", () => {
    const { przyjete, bledy } = wybierzPlikiZgloszenia([], [plik("pismo.PDF", "")]);
    expect(bledy).toEqual([]);
    expect(przyjete).toHaveLength(1);
    expect(przyjete[0].type).toBe("application/pdf");
    expect(przyjete[0].name).toBe("pismo.PDF");
  });

  it("EXE i plik bez rozszerzenia z type '' są odrzucone", () => {
    const { przyjete, bledy } = wybierzPlikiZgloszenia([], [plik("a.exe", ""), plik("bez-rozszerzenia", "")]);
    expect(przyjete).toEqual([]);
    expect(bledy).toHaveLength(2);
  });
});

