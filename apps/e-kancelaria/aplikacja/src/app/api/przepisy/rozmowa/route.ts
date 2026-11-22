// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";
import { uzytkownikSesji } from "@/lib/sesja";
import { zuzyjZapytanieAi } from "@/lib/limit-lex-ai";
import { BUDZET } from "@/lib/rozmowa-kontrakt";
import { utworzSesje } from "@/lib/rozmowa-sesja";
import { zbudujStrumien } from "@/lib/rozmowa-strumien";
import { blad, granicaZapytan, sprawdzZrodlo, NAGLOWKI_SSE } from "@/lib/rozmowa-wejscie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Otwarcie rozmowy z bazą Danaco LEX. Strumień zdarzeń SSE — kontrakt.json
 * -> transport.trasy.start (`POST /rozmowa`).
 *
 * KONTROLA SESJI JEST TU OD PIERWSZEJ WERSJI. Trasa uruchamia model na treści
 * podanej przez żądającego i przeszukuje bazę, więc stoi na tych samych
 * warunkach co `/api/przepisy/szukaj` i `/api/przepisy/orzeczenie`: bez ważnego
 * ciasteczka sesji odpowiedź to 401 `wymagane_konto`, zanim cokolwiek zostanie
 * policzone. Do 05.09.2026 trasa `/api/przepisy/asystent` tej kontroli nie miała —
 * ta luka została zamknięta w etapie E3, a nowa trasa nie mogła jej powtórzyć.
 *
 * Od 09.10.2026 kontrolą jest rozliczenie zapytania AI w Workerze (sesja konta + limit planu,
 * zapytania jednorazowe albo kredyty); rozmowa bez omówienia oddaje zapytanie.
 */
export async function POST(req: NextRequest) {
  const obce = sprawdzZrodlo(req);
  if (obce) return obce;

  // Rozmowa należy do konta, które ją otworzyło (SEC-06): potrzebny identyfikator, nie sam fakt zalogowania.
  const uzytkownik = await uzytkownikSesji();
  if (!uzytkownik) {
    return blad("wymagane_konto", "Rozmowa z bazą wymaga konta", 401);
  }

  const limit = granicaZapytan(req, "rozmowa");
  if (limit) return limit;

  let cialo: { fraza?: string; id_sesji?: string | null };
  try {
    cialo = (await req.json()) as typeof cialo;
  } catch {
    return blad("zle_zadanie", "Nieprawidłowe żądanie", 400);
  }

  const fraza = String(cialo.fraza || "").trim().slice(0, 2000);
  if (fraza.length < 3) {
    return blad("za_krotkie_zapytanie", "Wpisz co najmniej trzy znaki.", 400);
  }

  const zuzycie = await zuzyjZapytanieAi("rozmowa");
  if (!zuzycie.ok) return blad(zuzycie.kod, zuzycie.komunikat, zuzycie.status);

  // `zlozone` rozstrzyga się dopiero po rozbiorze, więc sesja startuje z budżetem
  // podstawowym; pętla podnosi go do `rundy_maks_zlozone`, gdy rozbiór tak orzeknie.
  const sesja = utworzSesje(fraza, false, uzytkownik);

  return new Response(zbudujStrumien(sesja, { poNiepowodzeniu: zuzycie.zwroc }), {
    headers: { ...NAGLOWKI_SSE, "X-Id-Sesji": sesja.id, "X-Sesja-Ttl-S": String(BUDZET.sesja_ttl_s) },
  });
}

/** Metody inne niż POST nie otwierają rozmowy — jawny 405 zamiast 404 Next. */
export function GET() {
  return NextResponse.json(
    { ok: false, error: "Rozmowę otwiera POST", kod: "zla_metoda" },
    { status: 405, headers: { Allow: "POST" } },
  );
}
