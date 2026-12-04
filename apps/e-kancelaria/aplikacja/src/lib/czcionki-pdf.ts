// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFile } from "fs/promises";
import path from "path";

// Czcionki PDF z polskimi znakami: kopia w repozytorium (assets/fonts, w wydaniu
// przez outputFileTracingIncludes), zapasem wspólne czcionki serwera i systemowe.
const PLIKI = { zwykla: "DejaVuSans.ttf", pogrubiona: "DejaVuSans-Bold.ttf" } as const;

export function katalogiCzcionek(): string[] {
  return [
    process.env.CZCIONKI_PDF_KATALOG,
    path.join(process.cwd(), "assets", "fonts"),
    "/danaco-server/danaco-services/fonts/app/systemowe/truetype/dejavu",
    "/usr/share/fonts/truetype/dejavu",
  ].filter((k): k is string => !!k);
}

export interface CzcionkiPdf {
  zwykla: Uint8Array;
  pogrubiona: Uint8Array;
}

let wczytane: Promise<CzcionkiPdf> | null = null;

async function wczytaj(): Promise<CzcionkiPdf> {
  const proby: string[] = [];
  for (const katalog of katalogiCzcionek()) {
    try {
      const [zwykla, pogrubiona] = await Promise.all([
        readFile(path.join(/*turbopackIgnore: true*/ katalog, PLIKI.zwykla)),
        readFile(path.join(/*turbopackIgnore: true*/ katalog, PLIKI.pogrubiona)),
      ]);
      return { zwykla, pogrubiona };
    } catch {
      proby.push(katalog);
    }
  }
  throw new Error(`Brak czcionek PDF (${PLIKI.zwykla}) w: ${proby.join(", ")}`);
}

export function czcionkiPdf(): Promise<CzcionkiPdf> {
  if (!wczytane) {
    wczytane = wczytaj().catch((blad) => {
      wczytane = null;
      throw blad;
    });
  }
  return wczytane;
}
