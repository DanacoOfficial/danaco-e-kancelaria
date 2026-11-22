// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { PDFDocument, rgb as kolorPdf, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { czcionkiPdf } from "./czcionki-pdf";

/**
 * Treść z bazy Danaco LEX zapisywana w przestrzeni konta: jako notatka (tekst) albo dokument PDF.
 * Treść pobiera serwer witryny z bazy (nie przeglądarka), więc zapis odpowiada temu, co jest w bazie.
 */
export interface DokumentLex {
  tytul: string;
  metryka: string;
  sekcje: Array<{ naglowek?: string; tekst: string }>;
  /** Odnośnik do pozycji w bazie (zapisywany przy pozycji przestrzeni konta). */
  zrodlo: Record<string, string>;
}

const SERWIS = "e-kancelaria.app";
const ZRODLO = "Baza prawa Danaco LEX";
const STOPKA = "Treść pobrana z bazy prawa Danaco LEX przez serwis e-kancelaria.app.";

export function tekstNotatki(d: DokumentLex): string {
  const czesci = [d.metryka, ...d.sekcje.map((s) => (s.naglowek ? `${s.naglowek}\n${s.tekst}` : s.tekst)), `Źródło: ${ZRODLO}.`];
  return czesci.filter((c) => c && c.trim()).join("\n\n");
}

export function nazwaPlikuLex(d: DokumentLex): string {
  const trzon = d.tytul
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60) || "baza_lex";
  return `${trzon}.pdf`;
}

/** Dokument PDF na papierze serwisu: tytuł, metryka, sekcje treści w całości, stopka ze źródłem. */
export async function dokumentLexPdf(d: DokumentLex): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(`${d.tytul} — ${ZRODLO}`);
  pdf.setProducer(SERWIS);
  const czcionki = await czcionkiPdf();
  const zwykla = await pdf.embedFont(czcionki.zwykla, { subset: true });
  const pogrubiona = await pdf.embedFont(czcionki.pogrubiona, { subset: true });

  const A4 = { szerokosc: 595.28, wysokosc: 841.89 };
  const margines = 70.87;
  const szerokoscTekstu = A4.szerokosc - 2 * margines;
  const zloty: [number, number, number] = [0.72, 0.55, 0.21];
  let strona: PDFPage = pdf.addPage([A4.szerokosc, A4.wysokosc]);
  let y = A4.wysokosc - 80;

  const naglowekStrony = () => {
    strona.drawText(SERWIS, { x: margines, y: A4.wysokosc - 42, size: 10, font: pogrubiona, color: kolorPdf(...zloty) });
    const szer = zwykla.widthOfTextAtSize(ZRODLO, 9);
    strona.drawText(ZRODLO, { x: A4.szerokosc - margines - szer, y: A4.wysokosc - 42, size: 9, font: zwykla, color: kolorPdf(0.4, 0.4, 0.4) });
    strona.drawLine({
      start: { x: margines, y: A4.wysokosc - 52 }, end: { x: A4.szerokosc - margines, y: A4.wysokosc - 52 },
      thickness: 0.7, color: kolorPdf(...zloty),
    });
  };

  const lamanie = (tekst: string, czcionka: PDFFont, rozmiar: number): string[] => {
    const wiersze: string[] = [];
    for (const linia of tekst.split("\n")) {
      let biezacy = "";
      for (const slowo of linia.split(/\s+/).filter(Boolean)) {
        const proba = biezacy ? `${biezacy} ${slowo}` : slowo;
        if (czcionka.widthOfTextAtSize(proba, rozmiar) <= szerokoscTekstu) biezacy = proba;
        else {
          if (biezacy) wiersze.push(biezacy);
          biezacy = slowo;
        }
      }
      wiersze.push(biezacy);
    }
    return wiersze;
  };

  const pisz = (tekst: string, o: { czcionka?: PDFFont; rozmiar?: number; odstepPo?: number; kolor?: [number, number, number] } = {}) => {
    const czcionka = o.czcionka ?? zwykla;
    const rozmiar = o.rozmiar ?? 10.5;
    const interlinia = rozmiar * 1.45;
    for (const wiersz of lamanie(tekst, czcionka, rozmiar)) {
      if (y - interlinia < margines + 24) {
        strona = pdf.addPage([A4.szerokosc, A4.wysokosc]);
        y = A4.wysokosc - margines;
        naglowekStrony();
      }
      strona.drawText(wiersz, { x: margines, y: y - rozmiar, size: rozmiar, font: czcionka, color: kolorPdf(...(o.kolor ?? [0, 0, 0])) });
      y -= interlinia;
    }
    y -= o.odstepPo ?? 0;
  };

  naglowekStrony();
  pisz(d.tytul, { czcionka: pogrubiona, rozmiar: 15, odstepPo: 6 });
  if (d.metryka) pisz(d.metryka, { rozmiar: 9.5, kolor: [0.35, 0.35, 0.35], odstepPo: 16 });
  for (const s of d.sekcje) {
    if (s.naglowek) pisz(s.naglowek, { czcionka: pogrubiona, rozmiar: 11.5, odstepPo: 4 });
    for (const akapit of s.tekst.replace(/\r\n/g, "\n").split(/\n{2,}/)) {
      if (akapit.trim()) pisz(akapit.trim(), { odstepPo: 7 });
    }
    y -= 8;
  }
  y -= 10;
  pisz(`Pobrano ${new Date().toLocaleDateString("pl-PL")}. ${STOPKA}`, { rozmiar: 8.5, kolor: [0.33, 0.33, 0.33] });
  return pdf.save();
}
