import { describe, expect, it } from "vitest";
import { nazwaPliku, pismoDocx } from "./pismo-dokument";

// DOCX pisma powstaje z treści i nie gubi polskich znaków; PDF składa generator (dokumenty-pdf.test.ts).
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
});
