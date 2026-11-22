// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";
import {
  szukajWBazie,
  ZAKRESY_SZUKANIA,
  type FiltryOrzecznictwa,
  type Sortowanie,
  type ZakresSzukania,
} from "@/lib/przepisy";
import { czyZalogowany } from "@/lib/sesja";
import { MAKS_ZNAKOW_ZAPYTANIA, zrodloDozwolone } from "../zrodlo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Jednolity kształt błędu dla wszystkich tras strefy prawa: zawsze
// { ok:false, kod:<slug>, error:<zdanie po polsku> }. Klient rozpoznaje po
// `kod`, użytkownik czyta `error`. Bez tego każda trasa mówiła inaczym głosem.
function blad(kod: string, komunikat: string, status: number) {
  return NextResponse.json({ ok: false, kod, error: komunikat }, { status });
}

// Wyszukiwanie idzie po bazie 2,8 mln orzeczeń — jedno zapytanie to realna
// praca po stronie danaco-data. Limit chroni bazę, nie użytkownika.
const OKNO_MS = 60_000;
const LIMIT_NA_OKNO = 20;
const ruch = new Map<string, number[]>();

// Powtorzone zapytanie w krotkim czasie obsluguje pamiec, nie baza.
const PAMIEC_MS = 5 * 60_000;
const pamiec = new Map<string, { czas: number; dane: unknown }>();

const SORTOWANIA: Sortowanie[] = ["trafnosc", "data_malejaco", "data_rosnaco"];

function adres(req: NextRequest): string {
  // nginx wpisuje X-Real-IP z adresu polaczenia; pierwszy element X-Forwarded-For
  // podaje sam klient, wiec limit dalo sie obejsc dowolna wartoscia naglowka.
  const rzeczywisty = req.headers.get("x-real-ip");
  if (rzeczywisty) return rzeczywisty.trim();
  const f = req.headers.get("x-forwarded-for") || "";
  const czlony = f.split(",").map((x) => x.trim()).filter(Boolean);
  return czlony.length ? czlony[czlony.length - 1] : "nieznany";
}

/** Pole przyjmujące tekst („SN"), listę („SN,SA") albo tablicę. */
function lista(wartosc: unknown): string[] | undefined {
  if (wartosc == null) return undefined;
  const czlony = Array.isArray(wartosc)
    ? wartosc.map((x) => String(x ?? ""))
    : String(wartosc).split(",");
  const czyste = czlony.map((x) => x.trim()).filter(Boolean).slice(0, 20).map((x) => x.slice(0, 60));
  return czyste.length ? czyste : undefined;
}

function data(wartosc: unknown): string | null {
  const t = String(wartosc ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
}

export async function POST(req: NextRequest) {
  if (!zrodloDozwolone(req.headers.get("origin"))) {
    return blad("niedozwolone_zrodlo", "Niedozwolone żądanie", 403);
  }

  // Baza Danaco LEX jest bezplatna, ale po rejestracji. Kontrola stoi tutaj,
  // a nie tylko w interfejsie: sam widok da sie ominac, punkt dostepowy nie.
  // Strony przepisow i artykulow zostaja publiczne — to 73 adresy w mapie
  // witryny i zamkniecie ich wypchneloby witryne z wyszukiwarki.
  if (!(await czyZalogowany())) {
    return blad("wymagane_konto", "Wyszukiwarka bazy wymaga konta", 401);
  }

  const ip = adres(req);
  const teraz = Date.now();
  const wpisy = (ruch.get(ip) || []).filter((t) => teraz - t < OKNO_MS);
  if (wpisy.length >= LIMIT_NA_OKNO) {
    return blad("za_duzo_zapytan", "Za dużo zapytań. Odczekaj chwilę.", 429);
  }
  wpisy.push(teraz);
  ruch.set(ip, wpisy);
  if (ruch.size > 5000) {
    for (const [k, v] of ruch) if (v.every((t) => teraz - t > OKNO_MS)) ruch.delete(k);
  }

  let body: {
    zapytanie?: string;
    limit?: number;
    od?: number;
    sad_typ?: unknown;
    dziedzina?: unknown;
    data_od?: unknown;
    data_do?: unknown;
    sortowanie?: unknown;
    zakresy?: unknown;
  };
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

  const limit = Math.min(Math.max(Number(body.limit) || 10, 3), 25);

  // Stronicowanie. Przesunięcie liczy się osobno w każdym zakresie, bo baza
  // oddaje cztery niezależne rankingi, nie jeden wspólny.
  const surowe_od = Number(body.od);
  if (body.od != null && (!Number.isFinite(surowe_od) || surowe_od < 0 || surowe_od > 1000)) {
    return blad("zle_stronicowanie", "Pole „od” musi być liczbą z zakresu 0–1000.", 400);
  }
  const od = Math.max(0, Math.min(Number.isFinite(surowe_od) ? surowe_od : 0, 1000));

  const dataOd = data(body.data_od);
  const dataDo = data(body.data_do);
  if (body.data_od != null && String(body.data_od).trim() && !dataOd) {
    return blad("zle_filtry", "Data początkowa musi mieć postać RRRR-MM-DD.", 400);
  }
  if (body.data_do != null && String(body.data_do).trim() && !dataDo) {
    return blad("zle_filtry", "Data końcowa musi mieć postać RRRR-MM-DD.", 400);
  }
  if (dataOd && dataDo && dataOd > dataDo) {
    return blad("zle_filtry", "Data początkowa jest późniejsza niż końcowa.", 400);
  }

  const filtry: FiltryOrzecznictwa = {
    sad_typ: lista(body.sad_typ),
    dziedzina: lista(body.dziedzina),
    data_od: dataOd,
    data_do: dataDo,
  };

  const sortowanieSurowe = String(body.sortowanie ?? "trafnosc").trim() as Sortowanie;
  if (!SORTOWANIA.includes(sortowanieSurowe)) {
    return blad("zle_sortowanie", `Nieznane sortowanie. Dozwolone: ${SORTOWANIA.join(", ")}.`, 400);
  }

  const zakresyZadane = lista(body.zakresy);
  const nieznany = zakresyZadane?.find(
    (z) => !(ZAKRESY_SZUKANIA as readonly string[]).includes(z.toLowerCase()),
  );
  if (nieznany) {
    return blad("zly_zakres", `Nieznany zakres „${nieznany}”. Dozwolone: ${ZAKRESY_SZUKANIA.join(", ")}.`, 400);
  }
  const zakresy = zakresyZadane?.map((z) => z.toLowerCase() as ZakresSzukania);

  const klucz = JSON.stringify({
    q: zapytanie.toLowerCase(),
    limit,
    od,
    s: filtry.sad_typ?.map((x) => x.toLowerCase()).sort() ?? null,
    d: filtry.dziedzina?.map((x) => x.toLowerCase()).sort() ?? null,
    do_: dataOd,
    dd: dataDo,
    sort: sortowanieSurowe,
    z: zakresy?.slice().sort() ?? null,
  });
  const zapamietane = pamiec.get(klucz);
  if (zapamietane && teraz - zapamietane.czas < PAMIEC_MS) {
    return NextResponse.json({ ok: true, wynik: zapamietane.dane, zPamieci: true });
  }

  const wynik = await szukajWBazie(zapytanie, limit, {
    od,
    filtry,
    sortowanie: sortowanieSurowe,
    zakresy,
  });
  if (!wynik) {
    return blad("baza_niedostepna", "Baza prawa chwilowo nie odpowiada. Spróbuj ponownie.", 503);
  }
  pamiec.set(klucz, { czas: teraz, dane: wynik });
  if (pamiec.size > 300) {
    for (const [k, v] of pamiec) if (teraz - v.czas > PAMIEC_MS) pamiec.delete(k);
  }
  return NextResponse.json({ ok: true, wynik });
}
