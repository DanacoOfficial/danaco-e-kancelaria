import { AlignmentType, Document, Packer, Paragraph, TextRun } from "docx";

/**
 * Pismo do edycji w DOCX (opcja dodatkowa). PDF pisma i raportu składa generator
 * infrastruktura/generator-pdf w zatwierdzonym układzie (src/lib/dokumenty-pdf.ts).
 */
export interface PismoDoDokumentu {
  rodzaj: string;
  petitum: string;
  uzasadnienie: string;
  podpis_section?: string | null;
}

const PODPIS_DOMYSLNY = "Miejscowość, dnia .......................       Podpis strony/pełnomocnika";
const ZASTRZEZENIE =
  "Pismo stanowi wzór przygotowany przez system e-kancelaria.app na podstawie przekazanych informacji. " +
  "Przed złożeniem w sądzie lub urzędzie zalecamy weryfikację przez adwokata lub radcę prawnego.";

function akapity(tekst: string): string[] {
  return tekst.replace(/\r\n/g, "\n").split(/\n{2,}/).map((a) => a.trim()).filter(Boolean);
}

export function nazwaPliku(pismo: PismoDoDokumentu, rozszerzenie: "docx" | "pdf"): string {
  const trzon = pismo.rodzaj.toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "")
    .slice(0, 60) || "pismo";
  return `pismo_${trzon}.${rozszerzenie}`;
}

export async function pismoDocx(pismo: PismoDoDokumentu): Promise<Buffer> {
  const naglowek = (tekst: string) =>
    new Paragraph({
      spacing: { before: 360, after: 160 },
      children: [new TextRun({ text: tekst, bold: true, size: 24 })],
    });
  const tresc = (tekst: string) =>
    akapity(tekst).map(
      (a) =>
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 160, line: 320 },
          children: a.split("\n").flatMap((w, i) => (i ? [new TextRun({ break: 1 }), new TextRun(w)] : [new TextRun(w)])),
        }),
    );

  const dokument = new Document({
    creator: "e-kancelaria.app",
    title: pismo.rodzaj,
    styles: { default: { document: { run: { font: "Times New Roman", size: 24 } } } },
    sections: [
      {
        properties: { page: { margin: { top: 1418, bottom: 1418, left: 1418, right: 1418 } } },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 480 },
            children: [new TextRun({ text: pismo.rodzaj.toUpperCase(), bold: true, size: 28 })],
          }),
          naglowek("Żądanie"),
          ...tresc(pismo.petitum),
          naglowek("Uzasadnienie"),
          ...tresc(pismo.uzasadnienie),
          new Paragraph({ spacing: { before: 720 }, children: [new TextRun(pismo.podpis_section || PODPIS_DOMYSLNY)] }),
          new Paragraph({
            spacing: { before: 720 },
            children: [new TextRun({ text: ZASTRZEZENIE, italics: true, size: 18, color: "555555" })],
          }),
        ],
      },
    ],
  });
  return Packer.toBuffer(dokument);
}
