// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";
import { zuzyjZapytanieAi } from "@/lib/limit-lex-ai";
import { asystentCliWlaczony, zapytajAsystentaCli, LIMIT_ASYSTENTA_CLI_MS } from "@/lib/asystent-cli";
import {
  WYSZUKIWARKA,
  type PomiarWywolania,
  policzWywolanie,
  zapiszZuzycie,
  znacznikUslugi,
} from "@/lib/uslugi-ai";
import { MAKS_ZNAKOW_ZAPYTANIA, zrodloDozwolone } from "../zrodlo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Omówienie wyników należy do USŁUGI WYSZUKIWARKI (§ 5.2): model Sonnet 5,
 * długość odpowiedzi z promptu (bez stałego limitu tokenów), własny klucz, własny licznik zużycia i własny
 * dziennik. Usługa analizy prawnej pracuje obok, na osobnej trasie i osobnym
 * kluczu — te dwa potoki nie stykają się w żadnym punkcie tego pliku.
 */
function blad(kod: string, komunikat: string, status: number) {
  return NextResponse.json({ ok: false, error: komunikat, kod }, { status });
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

interface Trafienie { typ: string; etykieta: string; migawka: string }

export async function POST(req: NextRequest) {
  const start = Date.now();
  if (!zrodloDozwolone(req.headers.get("origin"))) {
    return blad("niedozwolone_zrodlo", "Niedozwolone żądanie", 403);
  }

  const ip = adres(req);
  const stan = policzWywolanie(WYSZUKIWARKA, ip);
  if (stan.przekroczony) {
    await zapiszZuzycie(WYSZUKIWARKA, { trasa: "/api/przepisy/asystent", kod: "za_duzo_zapytan", stan });
    return blad("za_duzo_zapytan", "Za dużo pytań. Odczekaj chwilę.", 429);
  }

  let body: { zapytanie?: string; trafienia?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return blad("zle_zadanie", "Nieprawidłowe żądanie", 400);
  }

  const zapytanie = String(body.zapytanie || "").trim();
  if (zapytanie.length > MAKS_ZNAKOW_ZAPYTANIA) {
    return blad("za_dlugie_zapytanie", `Zapytanie jest zbyt długie (najwyżej ${MAKS_ZNAKOW_ZAPYTANIA} znaków). Skróć je.`, 400);
  }
  if (zapytanie.length < 3) {
    return blad("za_krotkie_zapytanie", "Wpisz co najmniej trzy znaki.", 400);
  }

  const trafienia: Trafienie[] = Array.isArray(body.trafienia)
    ? (body.trafienia as Array<Record<string, unknown>>).slice(0, 12).map((w) => ({
        typ: String(w?.typ ?? "").slice(0, 20),
        etykieta: String(w?.etykieta ?? "").slice(0, 120),
        migawka: String(w?.migawka ?? "").slice(0, 280),
      }))
    : [];

  // Wymóg konta i rozliczenie zapytania: limit tygodniowy planu, zapytania jednorazowe albo kredyty.
  // Zapytanie, na które asystent nie odpowiedział, wraca na konto użytkownika.
  const zuzycie = await zuzyjZapytanieAi("asystent");
  if (!zuzycie.ok) return blad(zuzycie.kod, zuzycie.komunikat, zuzycie.status);

  if (asystentCliWlaczony()) {
    const przerwijCli = new AbortController();
    const zegarCli = setTimeout(() => przerwijCli.abort(), LIMIT_ASYSTENTA_CLI_MS);
    try {
      const wynik = await zapytajAsystentaCli({ pytanie: zapytanie, tryb: "wyszukiwanie", trafienia }, przerwijCli.signal);
      await zapiszZuzycie(WYSZUKIWARKA, {
        trasa: "/api/przepisy/asystent",
        kod: wynik.ok ? "ok" : `cli_${wynik.kod || wynik.status}`,
        czasMs: Date.now() - start,
        znakowWejscia: zapytanie.length,
        znakowOdpowiedzi: wynik.odpowiedz?.length,
        stan,
        pomiar: { model: wynik.model },
      });
      if (!wynik.ok || !wynik.odpowiedz) {
        await zuzycie.zwroc();
        return blad("asystent_niedostepny", "Asystent chwilowo niedostępny", 503);
      }
      return NextResponse.json({ ok: true, odpowiedz: wynik.odpowiedz });
    } catch {
      const czas = przerwijCli.signal.aborted;
      await zuzycie.zwroc();
      await zapiszZuzycie(WYSZUKIWARKA, { trasa: "/api/przepisy/asystent", kod: czas ? "przekroczony_czas" : "cli_nieosiagalny", czasMs: Date.now() - start, stan });
      return czas
        ? blad("przekroczony_czas", "Asystent nie odpowiedział na czas", 504)
        : blad("asystent_niedostepny", "Asystent chwilowo niedostępny", 503);
    } finally {
      clearTimeout(zegarCli);
    }
  }

  if (!WYSZUKIWARKA.sekret) {
    await zuzycie.zwroc();
    await zapiszZuzycie(WYSZUKIWARKA, { trasa: "/api/przepisy/asystent", kod: "brak_klucza", stan });
    return blad("asystent_niedostepny", "Asystent chwilowo niedostępny", 503);
  }

  const przerwij = new AbortController();
  const zegar = setTimeout(() => przerwij.abort(), 30_000);
  try {
    const res = await fetch(`${WYSZUKIWARKA.adres}/internal/lex-omowienie`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Worker-Secret": WYSZUKIWARKA.sekret,
        "X-Danaco-Usluga": WYSZUKIWARKA.nazwa,
      },
      // Model i limit odpowiedzi jadą w ładunku, żeby odbiorca nie musiał ich
      // zgadywać z adresu trasy. Limitu tokenów domyślnie nie ma.
      body: JSON.stringify({ zapytanie, trafienia, ...znacznikUslugi(WYSZUKIWARKA) }),
      signal: przerwij.signal,
    });
    const dane = (await res.json().catch(() => ({}))) as { ok?: boolean; omowienie?: string; pomiar?: PomiarWywolania };
    if (!res.ok || !dane.ok || !dane.omowienie) {
      await zuzycie.zwroc();
      await zapiszZuzycie(WYSZUKIWARKA, {
        trasa: "/api/przepisy/asystent",
        kod: `odmowa_${res.status}`,
        czasMs: Date.now() - start,
        stan,
      });
      return blad("asystent_niedostepny", "Asystent chwilowo niedostępny", 503);
    }
    await zapiszZuzycie(WYSZUKIWARKA, {
      trasa: "/api/przepisy/asystent",
      kod: "ok",
      czasMs: Date.now() - start,
      znakowWejscia: zapytanie.length,
      znakowOdpowiedzi: dane.omowienie.length,
      stan,
      pomiar: dane.pomiar,
    });
    return NextResponse.json({ ok: true, odpowiedz: dane.omowienie });
  } catch {
    await zuzycie.zwroc();
    await zapiszZuzycie(WYSZUKIWARKA, {
      trasa: "/api/przepisy/asystent",
      kod: "przekroczony_czas",
      czasMs: Date.now() - start,
      stan,
    });
    return blad("przekroczony_czas", "Asystent nie odpowiedział na czas", 504);
  } finally {
    clearTimeout(zegar);
  }
}
