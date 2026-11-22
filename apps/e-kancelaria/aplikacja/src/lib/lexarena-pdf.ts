// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { wygladaNaPdf } from "./dokumenty-pdf";
import { KATEGORIE_ZAMOWIEN } from "./produkty";

/** Raport sesji LexArena zapisany w Workerze (ocena i skrypt odpowiedzi). */
export interface RaportLexArena {
  ocena: {
    scoring: number;
    uzasadnienieScoringu: string;
    ryzyka: Array<{ tytul: string; opis: string; podstawa: string }>;
    spojnosc: string;
    ton: string;
    przepisyPowolane: string[];
    rekomendacje: string[];
  };
  skrypt: {
    pytania: Array<{ pytanie: string; sugerowanaOdpowiedz: string; uwaga: string }>;
    kierunkiOrzecznicze: Array<{ przepis: string; sygnatura?: string; znaczenie: string }>;
  };
}

export interface DaneRaportuLexArena {
  sesjaId: string;
  kategoria: string;
  utworzono: number;
  raport: RaportLexArena;
}

const MIESIACE = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];

function dataSlownie(ts: number): string {
  const d = new Date(ts);
  return `${d.getUTCDate()} ${MIESIACE[d.getUTCMonth()]} ${d.getUTCFullYear()} r.`;
}

/**
 * Raport sesji w układzie raportu analizy (generator PDF): scoring jako rekomendacja, ryzyka jako ustalenia,
 * rekomendacje, skrypt odpowiedzi i kierunki orzecznicze jako warstwy. Wygląd dokumentu zostaje bez zmian.
 */
export function wynikRaportuLexArena(d: DaneRaportuLexArena): Record<string, unknown> {
  const { ocena, skrypt } = d.raport;
  const kategoria = KATEGORIE_ZAMOWIEN.find((k) => k.id === d.kategoria)?.etykieta ?? d.kategoria;
  const opisScoringu = [
    ocena.uzasadnienieScoringu,
    ocena.spojnosc && `Spójność odpowiedzi: ${ocena.spojnosc}`,
    ocena.ton && `Ton wypowiedzi: ${ocena.ton}`,
  ].filter(Boolean).join("\n\n");
  const warstwy = [
    { name: "Rekomendacje przed rozprawą", items: ocena.rekomendacje },
    {
      name: "Skrypt odpowiedzi na dziesięć najbardziej prawdopodobnych pytań",
      items: skrypt.pytania.map((p, i) => `${i + 1}. Pytanie: ${p.pytanie} Sugerowana odpowiedź: ${p.sugerowanaOdpowiedz}${p.uwaga ? ` Uwaga: ${p.uwaga}` : ""}`),
    },
    {
      name: "Przepisy i kierunki orzecznicze do weryfikacji w Danaco LEX",
      items: skrypt.kierunkiOrzecznicze.map((k) => `${k.przepis}${k.sygnatura ? ` (${k.sygnatura})` : ""} — ${k.znaczenie}`),
    },
    { name: "Przepisy powołane w sesji", items: ocena.przepisyPowolane },
  ].filter((w) => w.items.length > 0);
  return {
    action: { title: `Scoring szans: ${ocena.scoring}/100`, description: opisScoringu },
    findings: ocena.ryzyka.map((r, i) => ({ number: String(i + 1), description: [r.tytul, r.opis].filter(Boolean).join(". "), legalBasis: r.podstawa })),
    layers: warstwy,
    podtytul: "Symulacja rozprawy sądowej",
    metryka_wlasna: [["Data sesji", dataSlownie(d.utworzono)], ["Rodzaj sprawy", kategoria]],
    _meta: { generatedAt: new Date(d.utworzono).toISOString() },
  };
}

/** PDF raportu sesji ze składu generatora (bez pamięci podręcznej: raport powstaje raz na sesję). */
export async function pdfRaportuLexArena(d: DaneRaportuLexArena): Promise<Uint8Array> {
  const adres = `${process.env.GENERATOR_PDF_URL || "http://127.0.0.1:3500"}/raport`;
  const res = await fetch(adres, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Generator-Sekret": process.env.GENERATOR_PDF_SEKRET || "" },
    body: JSON.stringify({
      sprawa: { id: d.sesjaId, utworzono: d.utworzono },
      wynik: wynikRaportuLexArena(d),
      tytul: "Raport LexArena",
      opis_serwisu: "Raport z symulacji rozprawy",
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`generator ${res.status}`);
  const plik = new Uint8Array(await res.arrayBuffer());
  if (!wygladaNaPdf(plik)) throw new Error("generator: odpowiedź nie jest kompletnym PDF");
  return plik;
}
