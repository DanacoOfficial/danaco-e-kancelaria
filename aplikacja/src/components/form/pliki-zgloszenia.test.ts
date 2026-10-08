import { describe, expect, it } from "vitest";
import { MAKS_PLIKOW, MAKS_ROZMIAR_PLIKU, wybierzPlikiZgloszenia } from "./pliki-zgloszenia";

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

  it("odrzuca plik tekstowy z „Twojego Case” z komunikatem wskazującym plik", () => {
    const { przyjete, bledy } = wybierzPlikiZgloszenia([], [plik("notatka.txt", "text/plain"), plik("pismo.pdf", "application/pdf")]);
    expect(przyjete.map((p) => p.name)).toEqual(["pismo.pdf"]);
    expect(bledy).toEqual(["Nieobsługiwany format: notatka.txt"]);
  });

  it("odrzuca plik powyżej 20 MB", () => {
    const { przyjete, bledy } = wybierzPlikiZgloszenia([], [plik("skan.pdf", "application/pdf", MAKS_ROZMIAR_PLIKU + 1)]);
    expect(przyjete).toEqual([]);
    expect(bledy[0]).toContain("skan.pdf");
  });

  it("liczy pliki już dołączone do limitu 10 plików", () => {
    const dolaczone = Array.from({ length: MAKS_PLIKOW - 1 }, () => ({ size: 1 }));
    const { przyjete, bledy } = wybierzPlikiZgloszenia(dolaczone, [plik("x.pdf", "application/pdf"), plik("y.pdf", "application/pdf")]);
    expect(przyjete.map((p) => p.name)).toEqual(["x.pdf"]);
    expect(bledy).toEqual([`Maksymalnie ${MAKS_PLIKOW} plików`]);
  });

  it("pilnuje łącznego limitu 60 MB razem z plikami już dołączonymi", () => {
    const dolaczone = [{ size: 19 * MB }, { size: 19 * MB }, { size: 19 * MB }];
    const { przyjete, bledy } = wybierzPlikiZgloszenia(dolaczone, [plik("duzy.pdf", "application/pdf", 4 * MB), plik("maly.pdf", "application/pdf", MB)]);
    expect(przyjete.map((p) => p.name)).toEqual(["maly.pdf"]);
    expect(bledy[0]).toContain("duzy.pdf");
  });
});
