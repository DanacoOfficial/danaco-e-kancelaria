// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Wejscie tras rozmowy: jednolity ksztalt bledu, kontrola zrodla, limit zapytan,
// naglowki SSE. Jedno miejsce, zeby obie trasy rozmowy mialy identyczne warunki
// wejscia — i zeby dopisanie trzeciej nie zaczynalo sie od kopiowania tych warunkow.

import { NextRequest, NextResponse } from "next/server";
import { pochodzenieWitryny } from "@/lib/strefa-klienta";

/** Kształt błędu tras strefy prawa: zdanie w `error`, stały identyfikator w `kod`. */
export function blad(kod: string, komunikat: string, status: number) {
  return NextResponse.json({ ok: false, error: komunikat, kod }, { status });
}

// Porównanie dokładne: prefiks przepuszczał „https://e-kancelaria.app.obca.pl”.
export function zrodloRozmowyDozwolone(origin: string | null | undefined): boolean {
  return !origin || pochodzenieWitryny(origin);
}

export function sprawdzZrodlo(req: NextRequest): NextResponse | null {
  if (!zrodloRozmowyDozwolone(req.headers.get("origin"))) {
    return blad("niedozwolone_zrodlo", "Niedozwolone żądanie", 403);
  }
  return null;
}

// Rozmowa jest drozsza od pojedynczego zapytania — jeden bieg zajmuje engine na
// 61-97 s, a engine ma dwa miejsca rownolegle na obie witryny razem. Stad limit
// nizszy niz 10/min z trasy asystenta.
const OKNO_MS = 60_000;
const LIMIT = Number(process.env.DANACO_LEX_ROZMOWA_LIMIT_NA_MINUTE || 4);
const MAKS_KLUCZY = 20_000;
const CO_ILE_SPRZATAC = 1024;
const ruch = new Map<string, number[]>();
let wywolaniaOdSprzatania = 0;

function usunWygasle(teraz: number): void {
  for (const [klucz, wpisy] of ruch) {
    const aktualne = wpisy.filter((t) => teraz - t < OKNO_MS);
    if (aktualne.length) ruch.set(klucz, aktualne);
    else ruch.delete(klucz);
  }
}

function adres(req: NextRequest): string {
  // nginx wpisuje X-Real-IP z adresu polaczenia; pierwszy element X-Forwarded-For
  // podaje sam klient, wiec limit dalo sie obejsc dowolna wartoscia naglowka.
  const rzeczywisty = req.headers.get("x-real-ip");
  if (rzeczywisty) return rzeczywisty.trim();
  const f = req.headers.get("x-forwarded-for") || "";
  const czlony = f.split(",").map((x) => x.trim()).filter(Boolean);
  return czlony.length ? czlony[czlony.length - 1] : "nieznany";
}

export function granicaZapytan(req: NextRequest, trasa: string): NextResponse | null {
  const klucz = `${adres(req)}:${trasa}`;
  const teraz = Date.now();
  wywolaniaOdSprzatania++;
  if (wywolaniaOdSprzatania >= CO_ILE_SPRZATAC) {
    usunWygasle(teraz);
    wywolaniaOdSprzatania = 0;
  }
  const wpisy = (ruch.get(klucz) || []).filter((t) => teraz - t < OKNO_MS);
  if (wpisy.length >= LIMIT) {
    ruch.set(klucz, wpisy);
    return blad("za_duzo_zapytan", "Za dużo rozmów naraz. Odczekaj chwilę.", 429);
  }
  if (!ruch.has(klucz) && ruch.size >= MAKS_KLUCZY) {
    return blad("za_duzo_zapytan", "Za dużo rozmów naraz. Odczekaj chwilę.", 429);
  }
  wpisy.push(teraz);
  ruch.set(klucz, wpisy);
  return null;
}

/** kontrakt.json -> transport.naglowki_obowiazkowe.
 *  `X-Accel-Buffering: no` jest konieczne — bez niego nginx buforuje strumien
 *  i uzytkownik zobaczy wszystko naraz na koncu zamiast na biezaco. */
export const NAGLOWKI_SSE: Record<string, string> = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
};
