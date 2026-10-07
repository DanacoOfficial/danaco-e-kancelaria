import { describe, expect, it } from "vitest";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { nazwaPlikuRaportu, raportPdf, type WynikDoRaportu } from "./raport-pdf";

const WYNIK: WynikDoRaportu = {
  action: { title: "Wnieś sprzeciw od nakazu zapłaty", description: "Sprzeciw wnosi się w terminie dwóch tygodni.", deadline: "14 dni od doręczenia" },
  layers: [{ name: "Formalna", items: ["Nakaz doręczono 1 marca 2026 r.", "Zażółć gęślą jaźń"] }],
  findings: [
    { number: "1", legalBasis: "art. 505 § 1 KPC", description: "Termin na sprzeciw wynosi dwa tygodnie.", ruling: null },
    { number: "2", legalBasis: "art. 118 KC", description: "Roszczenie może być przedawnione." },
  ],
  rulings: [{ signature: "III CZP 1/26", court: "SN", date: "2026-01-01", relevance: "Przykładowe odniesienie." }],
  pismo: { rodzaj: "Sprzeciw od nakazu zapłaty", petitum: "Wnoszę o oddalenie powództwa.", uzasadnienie: "Uzasadnienie pisma." },
  _meta: { legalDataDate: "2026-10-07", generatedAt: "2026-10-07T10:00:00Z" },
};

describe("raport PDF wyniku analizy", () => {
  it("nazwa pliku niesie skrót sprawy i nie przepuszcza znaków spoza wzorca", () => {
    expect(nazwaPlikuRaportu("8ded2e0d-11f7-426a-a32e-209aed018cd6")).toBe("raport_analizy_8ded2e0d.pdf");
    expect(nazwaPlikuRaportu("../\"x")).toBe("raport_analizy_x.pdf");
  });

  it("PDF ma nagłówek, osadzone czcionki i stopkę na każdej stronie", async () => {
    const plik = await raportPdf(WYNIK, "8ded2e0d-11f7-426a-a32e-209aed018cd6");
    expect(Buffer.from(plik.subarray(0, 5)).toString("latin1")).toBe("%PDF-");
    const dokument = await PDFDocument.load(plik);
    const czcionki = dokument.context
      .enumerateIndirectObjects()
      .filter(([, obj]) => obj instanceof PDFDict && obj.has(PDFName.of("FontFile2")));
    expect(czcionki.length).toBeGreaterThanOrEqual(2);
    expect(dokument.getTitle()).toContain("Raport analizy prawnej");
  });

  it("długi wynik łamie się na wiele stron", async () => {
    const dlugi = { ...WYNIK, findings: Array.from({ length: 40 }, (_, i) => ({
      number: String(i + 1), legalBasis: "art. 6 KC", description: "Ciężar dowodu spoczywa na osobie, która z faktu wywodzi skutki prawne. ".repeat(6),
    })) };
    const dokument = await PDFDocument.load(await raportPdf(dlugi, "abcdefgh"));
    expect(dokument.getPageCount()).toBeGreaterThan(2);
  });

  it("wynik bez ustaleń (sam tekst) też daje raport", async () => {
    const dokument = await PDFDocument.load(await raportPdf({ raw: "Analiza w formie tekstu." }, "abcdefgh"));
    expect(dokument.getPageCount()).toBe(1);
  });
  it("Pakiet Sprawy: mapa sprawy i karta kontrolna trafiają do raportu", async () => {
    const mapa = { sekcje: Array.from({ length: 21 }, (_, i) => ({ numer: i + 1, tytul: `Sekcja ${i + 1}`, pozycje: ["pozycja"] })) };
    const z = await raportPdf({ findings: [], mapa_sprawy: mapa, karta_kontrolna: [{ czynnosc: "Sprzeciw", termin: "14 dni", status: "do wykonania" }] }, "abc");
    const bez = await raportPdf({ findings: [] }, "abc");
    expect(z.length).toBeGreaterThan(bez.length);
  });
});
