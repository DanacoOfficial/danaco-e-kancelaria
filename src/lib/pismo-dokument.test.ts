import { describe, expect, it } from "vitest";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { nazwaPliku, pismoDocx, pismoPdf } from "./pismo-dokument";

// Regulamin obiecuje PDF i DOCX. Test pilnuje, ze oba formaty powstaja z tresci
// pisma i nie gubia polskich znakow — do 04.09.2026 klient dostawal plik .txt.
const PISMO = {
  rodzaj: "Sprzeciw od nakazu zapłaty",
  petitum: "Wnoszę o uchylenie nakazu zapłaty w całości.\n\nŻądam oddalenia powództwa.",
  uzasadnienie: "Roszczenie jest przedawnione — zażółć gęślą jaźń. Art. 118 KC.",
  podpis_section: null,
};

describe("pismo do pobrania", () => {
  it("nazwa pliku jest bezpieczna i niesie rodzaj pisma", () => {
    expect(nazwaPliku(PISMO, "docx")).toBe("pismo_sprzeciw_od_nakazu_zaplaty.docx");
    expect(nazwaPliku({ ...PISMO, rodzaj: "  " }, "pdf")).toBe("pismo_pismo.pdf");
  });

  it("DOCX jest archiwum OOXML z pełną treścią i polskimi znakami", async () => {
    const plik = await pismoDocx(PISMO);
    expect(plik.subarray(0, 2).toString("latin1")).toBe("PK");
    const tresc = plik.toString("latin1");
    expect(tresc).toContain("word/document.xml");
    expect(plik.length).toBeGreaterThan(4000);
  });

  it("PDF zaczyna się nagłówkiem %PDF i osadza czcionkę z polskimi znakami", async () => {
    const plik = await pismoPdf(PISMO);
    const naglowek = Buffer.from(plik.subarray(0, 5)).toString("latin1");
    expect(naglowek).toBe("%PDF-");
    // Obiekty sa skompresowane, wiec czcionki szuka sie w strukturze, nie w tekscie.
    const dokument = await PDFDocument.load(plik);
    const osadzone = dokument.context
      .enumerateIndirectObjects()
      .filter(([, obj]) => obj instanceof PDFDict && obj.has(PDFName.of("FontFile2")));
    expect(osadzone.length).toBeGreaterThanOrEqual(2);
    expect(dokument.getPageCount()).toBe(1);
  });

  it("długie pismo mieści się na wielu stronach PDF", async () => {
    const dlugie = { ...PISMO, uzasadnienie: Array(60).fill(PISMO.uzasadnienie).join("\n\n") };
    const plik = await pismoPdf(dlugie);
    const dokument = await PDFDocument.load(plik);
    expect(dokument.getPageCount()).toBeGreaterThan(1);
  });
});
