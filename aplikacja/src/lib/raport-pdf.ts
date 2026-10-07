import { PDFDocument, rgb as kolorPdf, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { czcionkiPdf } from "./czcionki-pdf";

// Raport PDF wyniku analizy (pakiety: „Raport PDF do pobrania”). Treść pochodzi
// z wyniku sprawy pobranego z Workera tokenem dostępu, nie z przeglądarki.
export interface WynikDoRaportu {
  findings?: Array<{ number?: string; legalBasis?: string; description?: string; ruling?: string | null }>;
  action?: { title?: string; description?: string; deadline?: string | null } | null;
  layers?: Array<{ name?: string; items?: string[] }>;
  rulings?: Array<{ signature?: string; court?: string; date?: string; relevance?: string }>;
  pismo?: { rodzaj?: string; petitum?: string; uzasadnienie?: string; podpis_section?: string | null } | null;
  mapa_sprawy?: { sekcje?: Array<{ numer?: number; tytul?: string; pozycje?: string[] }> } | null;
  karta_kontrolna?: Array<{ czynnosc?: string; termin?: string | null; podstawa?: string | null; status?: string }> | null;
  raw?: string;
  _meta?: { legalDataDate?: string; generatedAt?: string; confidence?: string; confidenceNote?: string };
}

const SERWIS = "e-kancelaria.app";
const TYTUL = "Raport analizy prawnej";
const ZASTRZEZENIE =
  "e-kancelaria.app jest platformą analityczną, nie kancelarią adwokacką ani radcowską. Analiza ma " +
  "charakter pomocniczy i nie zastępuje konsultacji z prawnikiem w sprawach złożonych. Pismo jest wzorem " +
  "przygotowanym przez AI — przed złożeniem zalecamy weryfikację przez adwokata lub radcę prawnego.";
const MAX_POLA = 60_000;

function tekst(wartosc: unknown): string {
  return typeof wartosc === "string" ? wartosc.replace(/\r\n/g, "\n").slice(0, MAX_POLA).trim() : "";
}

function akapity(t: string): string[] {
  return t.split(/\n{2,}/).map((a) => a.trim()).filter(Boolean);
}

function dataPl(iso: string | undefined): string {
  const d = iso ? new Date(iso) : new Date();
  return Number.isNaN(d.getTime()) ? new Date().toLocaleDateString("pl-PL") : d.toLocaleDateString("pl-PL");
}

export function nazwaPlikuRaportu(idSprawy: string): string {
  const trzon = idSprawy.replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toLowerCase() || "sprawa";
  return `raport_analizy_${trzon}.pdf`;
}

export async function raportPdf(wynik: WynikDoRaportu, idSprawy: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(`${TYTUL} — ${SERWIS}`);
  pdf.setProducer(SERWIS);
  pdf.setCreator(SERWIS);
  const czcionki = await czcionkiPdf();
  const zwykla = await pdf.embedFont(czcionki.zwykla, { subset: true });
  const pogrubiona = await pdf.embedFont(czcionki.pogrubiona, { subset: true });

  const A4 = { szerokosc: 595.28, wysokosc: 841.89 };
  const margines = 70.87;
  const szerokoscTekstu = A4.szerokosc - 2 * margines;
  const zloty: [number, number, number] = [0.72, 0.55, 0.21];
  const szary: [number, number, number] = [0.35, 0.35, 0.35];
  let strona: PDFPage = pdf.addPage([A4.szerokosc, A4.wysokosc]);
  let y = 0;

  const papierFirmowy = () => {
    strona.drawText(SERWIS, { x: margines, y: A4.wysokosc - 42, size: 10, font: pogrubiona, color: kolorPdf(...zloty) });
    const szer = zwykla.widthOfTextAtSize(TYTUL, 9);
    strona.drawText(TYTUL, {
      x: A4.szerokosc - margines - szer, y: A4.wysokosc - 42, size: 9, font: zwykla, color: kolorPdf(0.4, 0.4, 0.4),
    });
    strona.drawLine({
      start: { x: margines, y: A4.wysokosc - 52 }, end: { x: A4.szerokosc - margines, y: A4.wysokosc - 52 },
      thickness: 0.7, color: kolorPdf(...zloty),
    });
    y = A4.wysokosc - 80;
  };

  const nowaStrona = () => {
    strona = pdf.addPage([A4.szerokosc, A4.wysokosc]);
    papierFirmowy();
  };

  const lamanie = (t: string, czcionka: PDFFont, rozmiar: number, szerokosc: number): string[] => {
    const wiersze: string[] = [];
    for (const linia of t.split("\n")) {
      let biezacy = "";
      for (const slowo of linia.split(/\s+/).filter(Boolean)) {
        const proba = biezacy ? `${biezacy} ${slowo}` : slowo;
        if (czcionka.widthOfTextAtSize(proba, rozmiar) <= szerokosc) {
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
    t: string,
    opcje: { czcionka?: PDFFont; rozmiar?: number; odstepPo?: number; kolor?: [number, number, number]; wciecie?: number } = {},
  ) => {
    if (!t) return;
    const czcionka = opcje.czcionka ?? zwykla;
    const rozmiar = opcje.rozmiar ?? 10.5;
    const wciecie = opcje.wciecie ?? 0;
    const interlinia = rozmiar * 1.45;
    for (const wiersz of lamanie(t, czcionka, rozmiar, szerokoscTekstu - wciecie)) {
      if (y - interlinia < margines + 24) nowaStrona();
      strona.drawText(wiersz, {
        x: margines + wciecie, y: y - rozmiar, size: rozmiar, font: czcionka, color: kolorPdf(...(opcje.kolor ?? [0, 0, 0])),
      });
      y -= interlinia;
    }
    y -= opcje.odstepPo ?? 0;
  };

  const sekcja = (naglowek: string) => {
    if (y - 60 < margines + 24) nowaStrona();
    y -= 10;
    pisz(naglowek, { czcionka: pogrubiona, rozmiar: 12.5, odstepPo: 6 });
  };

  papierFirmowy();
  pisz(TYTUL, { czcionka: pogrubiona, rozmiar: 16, odstepPo: 4 });
  const meta = wynik._meta ?? {};
  const metryka = [`Sprawa ${idSprawy.slice(0, 8).toUpperCase()}`, `Wygenerowano ${dataPl(meta.generatedAt)}`];
  if (meta.legalDataDate) metryka.push(`Stan prawny na dzień ${tekst(meta.legalDataDate)}`);
  pisz(metryka.join(" · "), { rozmiar: 9.5, kolor: szary, odstepPo: 12 });

  if (meta.confidence === "low" && meta.confidenceNote) {
    pisz(`Ograniczona pewność analizy: ${tekst(meta.confidenceNote)}`, { rozmiar: 9.5, kolor: zloty, odstepPo: 8 });
  }

  const akcja = wynik.action;
  if (akcja && (akcja.title || akcja.description)) {
    sekcja("Rekomendowany krok");
    pisz(tekst(akcja.title), { czcionka: pogrubiona, odstepPo: 3 });
    for (const a of akapity(tekst(akcja.description))) pisz(a, { odstepPo: 5 });
    if (akcja.deadline) pisz(`Termin: ${tekst(akcja.deadline)}`, { czcionka: pogrubiona, odstepPo: 4 });
  } else if (wynik.raw) {
    sekcja("Wynik analizy");
    for (const a of akapity(tekst(wynik.raw))) pisz(a, { odstepPo: 5 });
  }

  const warstwy = (wynik.layers ?? []).filter((w) => w?.name || w?.items?.length);
  if (warstwy.length) {
    sekcja("Warstwy analizy");
    for (const w of warstwy) {
      pisz(tekst(w.name), { czcionka: pogrubiona, rozmiar: 10.5, odstepPo: 2 });
      for (const el of w.items ?? []) pisz(`• ${tekst(el)}`, { wciecie: 10, odstepPo: 2 });
      y -= 4;
    }
  }

  const ustalenia = (wynik.findings ?? []).filter((f) => f?.description || f?.legalBasis);
  if (ustalenia.length) {
    sekcja("Ustalenia");
    ustalenia.forEach((f, i) => {
      pisz(`${tekst(f.number) || String(i + 1)}. ${tekst(f.legalBasis)}`, { czcionka: pogrubiona, odstepPo: 2 });
      for (const a of akapity(tekst(f.description))) pisz(a, { odstepPo: 3 });
      if (f.ruling) pisz(`Orzecznictwo: ${tekst(f.ruling)}`, { rozmiar: 9.5, kolor: szary, odstepPo: 3 });
      y -= 5;
    });
  }

  const orzeczenia = (wynik.rulings ?? []).filter((o) => o?.signature);
  if (orzeczenia.length) {
    sekcja("Orzecznictwo");
    for (const o of orzeczenia) {
      const naglowek = [tekst(o.signature), tekst(o.court), tekst(o.date)].filter(Boolean).join(" · ");
      pisz(naglowek, { czcionka: pogrubiona, rozmiar: 10, odstepPo: 2 });
      pisz(tekst(o.relevance), { odstepPo: 6 });
    }
  }

  const pismo = wynik.pismo;
  if (pismo && (pismo.petitum || pismo.uzasadnienie)) {
    sekcja(`Pismo procesowe: ${tekst(pismo.rodzaj) || "projekt"}`);
    pisz("Żądanie", { czcionka: pogrubiona, rozmiar: 10.5, odstepPo: 3 });
    for (const a of akapity(tekst(pismo.petitum))) pisz(a, { odstepPo: 5 });
    pisz("Uzasadnienie", { czcionka: pogrubiona, rozmiar: 10.5, odstepPo: 3 });
    for (const a of akapity(tekst(pismo.uzasadnienie))) pisz(a, { odstepPo: 5 });
  }

  // Pakiet Sprawy: mapa sprawy (21 sekcji) i karta kontrolna teczki.
  const sekcjeMapy = (wynik.mapa_sprawy?.sekcje ?? []).filter((m) => m?.tytul);
  if (sekcjeMapy.length) {
    sekcja("Mapa sprawy");
    sekcjeMapy.forEach((m, i) => {
      pisz(`${m.numer ?? i + 1}. ${tekst(m.tytul)}`, { czcionka: pogrubiona, rozmiar: 10.5, odstepPo: 2 });
      for (const el of m.pozycje ?? []) pisz(`• ${tekst(el)}`, { wciecie: 10, odstepPo: 2 });
      y -= 4;
    });
  }

  const karta = (wynik.karta_kontrolna ?? []).filter((k) => k?.czynnosc);
  if (karta.length) {
    sekcja("Karta kontrolna teczki");
    for (const k of karta) {
      pisz(tekst(k.czynnosc), { czcionka: pogrubiona, rozmiar: 10, odstepPo: 2 });
      const szczegoly = [k.termin ? `Termin: ${tekst(k.termin)}` : "", k.podstawa ? `Podstawa: ${tekst(k.podstawa)}` : "",
        k.status ? `Status: ${tekst(k.status)}` : ""].filter(Boolean).join(" · ");
      if (szczegoly) pisz(szczegoly, { rozmiar: 9.5, kolor: szary, odstepPo: 5 });
    }
  }

  y -= 14;
  pisz(ZASTRZEZENIE, { rozmiar: 8.5, kolor: szary });

  const strony = pdf.getPages();
  strony.forEach((s, i) => {
    const stopka = `Strona ${i + 1} z ${strony.length}`;
    const szer = zwykla.widthOfTextAtSize(stopka, 8);
    s.drawText(stopka, { x: (A4.szerokosc - szer) / 2, y: 36, size: 8, font: zwykla, color: kolorPdf(0.45, 0.45, 0.45) });
  });

  return pdf.save();
}
