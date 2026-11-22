// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { PDFDocument, rgb as kolorPdf, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { czcionkiPdf } from "./czcionki-pdf";

/**
 * Eksport pojedynczego orzeczenia do PDF na papierze firmowym serwisu (§ 7).
 * Układ: nagłówek serwisu, sygnatura, metryka, teza, pełne uzasadnienie,
 * stopka z numerem pozycji `DanacoLex<numer>` i datą pobrania. Treść idzie
 * w całości — dokument nie skraca ani tezy, ani uzasadnienia.
 */
export interface OrzeczenieDoPdf {
  sygnatura: string;
  danacoSygnatura: string | null;
  sad: string | null;
  rodzaj: string | null;
  dataWyroku: string | null;
  dziedzina: string | null;
  teza: string | null;
  tekst: string | null;
}

const SERWIS = "e-kancelaria.app";
const ZRODLO = "Baza prawa Danaco LEX";
const ZASTRZEZENIE =
  "Dokument pobrany z bazy prawa Danaco LEX przez serwis e-kancelaria.app. Treść orzeczenia " +
  "pochodzi ze zbioru urzędowego.";

export function nazwaPlikuOrzeczenia(o: OrzeczenieDoPdf): string {
  const trzon = (o.danacoSygnatura || o.sygnatura)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60) || "orzeczenie";
  return `orzeczenie_${trzon}.pdf`;
}

export async function orzeczeniePdf(o: OrzeczenieDoPdf): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(`${o.sygnatura} — ${ZRODLO}`);
  pdf.setProducer(SERWIS);
  const czcionki = await czcionkiPdf();
  const zwykla = await pdf.embedFont(czcionki.zwykla, { subset: true });
  const pogrubiona = await pdf.embedFont(czcionki.pogrubiona, { subset: true });

  const A4 = { szerokosc: 595.28, wysokosc: 841.89 };
  const margines = 70.87;
  const szerokoscTekstu = A4.szerokosc - 2 * margines;
  const zloty: [number, number, number] = [0.72, 0.55, 0.21];
  let strona: PDFPage = pdf.addPage([A4.szerokosc, A4.wysokosc]);
  let y = A4.wysokosc - margines;

  const papierFirmowy = () => {
    strona.drawText(SERWIS, {
      x: margines, y: A4.wysokosc - 42, size: 10, font: pogrubiona,
      color: kolorPdf(...zloty),
    });
    const podpis = ZRODLO;
    const szer = zwykla.widthOfTextAtSize(podpis, 9);
    strona.drawText(podpis, {
      x: A4.szerokosc - margines - szer, y: A4.wysokosc - 42, size: 9, font: zwykla,
      color: kolorPdf(0.4, 0.4, 0.4),
    });
    strona.drawLine({
      start: { x: margines, y: A4.wysokosc - 52 },
      end: { x: A4.szerokosc - margines, y: A4.wysokosc - 52 },
      thickness: 0.7, color: kolorPdf(...zloty),
    });
  };

  const nowaStrona = () => {
    strona = pdf.addPage([A4.szerokosc, A4.wysokosc]);
    y = A4.wysokosc - margines;
    papierFirmowy();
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

  const pisz = (
    tekst: string,
    opcje: { czcionka?: PDFFont; rozmiar?: number; odstepPo?: number; kolor?: [number, number, number] } = {},
  ) => {
    const czcionka = opcje.czcionka ?? zwykla;
    const rozmiar = opcje.rozmiar ?? 10.5;
    const interlinia = rozmiar * 1.45;
    for (const wiersz of lamanie(tekst, czcionka, rozmiar)) {
      if (y - interlinia < margines + 24) nowaStrona();
      const [r, g, b] = opcje.kolor ?? [0, 0, 0];
      strona.drawText(wiersz, { x: margines, y: y - rozmiar, size: rozmiar, font: czcionka, color: kolorPdf(r, g, b) });
      y -= interlinia;
    }
    y -= opcje.odstepPo ?? 0;
  };

  papierFirmowy();
  y = A4.wysokosc - 80;

  pisz(o.sygnatura, { czcionka: pogrubiona, rozmiar: 15, odstepPo: 6 });
  const metryka = [o.sad, o.rodzaj, o.dataWyroku, o.dziedzina].filter(Boolean).join(" · ");
  if (metryka) pisz(metryka, { rozmiar: 9.5, kolor: [0.35, 0.35, 0.35], odstepPo: 16 });

  if (o.teza) {
    pisz("Teza", { czcionka: pogrubiona, rozmiar: 11.5, odstepPo: 4 });
    pisz(o.teza, { odstepPo: 16 });
  }

  if (o.tekst) {
    pisz("Uzasadnienie", { czcionka: pogrubiona, rozmiar: 11.5, odstepPo: 4 });
    for (const akapit of o.tekst.replace(/\r\n/g, "\n").split(/\n{2,}/)) {
      const t = akapit.trim();
      if (t) pisz(t, { odstepPo: 7 });
    }
  } else if (!o.teza) {
    pisz("Baza nie ma zapisanej treści tego orzeczenia — została sama metryka.", {
      kolor: [0.35, 0.35, 0.35],
    });
  }

  y -= 18;
  const pobrano = new Date().toLocaleDateString("pl-PL");
  pisz(
    `${o.danacoSygnatura ? `Numer pozycji: ${o.danacoSygnatura}. ` : ""}Pobrano ${pobrano}. ${ZASTRZEZENIE}`,
    { rozmiar: 8.5, kolor: [0.33, 0.33, 0.33] },
  );

  return pdf.save();
}
