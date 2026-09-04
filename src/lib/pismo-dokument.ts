import { readFile } from "fs/promises";
import { AlignmentType, Document, Packer, Paragraph, TextRun } from "docx";
import { PDFDocument, rgb as kolorPdf, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

/**
 * Pismo do pobrania w DOCX i PDF. Regulamin obiecuje oba formaty; do 04.09.2026
 * klient dostawal plik tekstowy. Uklad jest neutralny (naglowek, zadanie,
 * uzasadnienie, podpis) — struktura wg art. 126–128 KPC i marka na dokumencie
 * czekaja na decyzje Operatora i wejda jako szablon, nie jako zmiana tej trasy.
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
const CZCIONKA = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf";
const CZCIONKA_POGRUBIONA = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf";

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

export async function pismoPdf(pismo: PismoDoDokumentu): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(pismo.rodzaj);
  pdf.setProducer("e-kancelaria.app");
  const zwykla = await pdf.embedFont(await readFile(CZCIONKA), { subset: true });
  const pogrubiona = await pdf.embedFont(await readFile(CZCIONKA_POGRUBIONA), { subset: true });

  const A4 = { szerokosc: 595.28, wysokosc: 841.89 };
  const margines = 70.87;
  const szerokoscTekstu = A4.szerokosc - 2 * margines;
  let strona: PDFPage = pdf.addPage([A4.szerokosc, A4.wysokosc]);
  let y = A4.wysokosc - margines;

  const nowaStrona = () => {
    strona = pdf.addPage([A4.szerokosc, A4.wysokosc]);
    y = A4.wysokosc - margines;
  };

  const lamanie = (tekst: string, czcionka: PDFFont, rozmiar: number): string[] => {
    const wiersze: string[] = [];
    for (const linia of tekst.split("\n")) {
      const slowa = linia.split(/\s+/).filter(Boolean);
      let biezacy = "";
      for (const slowo of slowa) {
        const proba = biezacy ? `${biezacy} ${slowo}` : slowo;
        if (czcionka.widthOfTextAtSize(proba, rozmiar) <= szerokoscTekstu) {
          biezacy = proba;
        } else {
          if (biezacy) wiersze.push(biezacy);
          biezacy = slowo;
        }
      }
      wiersze.push(biezacy);
    }
    return wiersze;
  };

  const pisz = (tekst: string, opcje: { czcionka?: PDFFont; rozmiar?: number; odstepPo?: number; srodek?: boolean; kolor?: [number, number, number] } = {}) => {
    const czcionka = opcje.czcionka ?? zwykla;
    const rozmiar = opcje.rozmiar ?? 11;
    const interlinia = rozmiar * 1.45;
    for (const wiersz of lamanie(tekst, czcionka, rozmiar)) {
      if (y - interlinia < margines) nowaStrona();
      const szer = czcionka.widthOfTextAtSize(wiersz, rozmiar);
      const x = opcje.srodek ? (A4.szerokosc - szer) / 2 : margines;
      const [r, g, b] = opcje.kolor ?? [0, 0, 0];
      strona.drawText(wiersz, { x, y: y - rozmiar, size: rozmiar, font: czcionka, color: kolorPdf(r, g, b) });
      y -= interlinia;
    }
    y -= opcje.odstepPo ?? 0;
  };

  pisz(pismo.rodzaj.toUpperCase(), { czcionka: pogrubiona, rozmiar: 14, srodek: true, odstepPo: 18 });
  pisz("Żądanie", { czcionka: pogrubiona, rozmiar: 12, odstepPo: 6 });
  for (const a of akapity(pismo.petitum)) pisz(a, { odstepPo: 8 });
  y -= 8;
  pisz("Uzasadnienie", { czcionka: pogrubiona, rozmiar: 12, odstepPo: 6 });
  for (const a of akapity(pismo.uzasadnienie)) pisz(a, { odstepPo: 8 });
  y -= 28;
  pisz(pismo.podpis_section || PODPIS_DOMYSLNY, { odstepPo: 28 });
  pisz(ZASTRZEZENIE, { rozmiar: 8.5, kolor: [0.33, 0.33, 0.33] });

  return pdf.save();
}
