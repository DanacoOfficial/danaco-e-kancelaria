// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";
import { pobierzLinieOrzecznicza, pobierzPowolania } from "@/lib/przepisy";
import { czyZalogowany } from "@/lib/sesja";
import { MAKS_ZNAKOW_ZAPYTANIA, zrodloDozwolone } from "../zrodlo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Linia orzecznicza (SPEC wyszukiwarki § 11.2). Trasa wyłącznie odczytowa:
// oddaje to, co zwróciła baza, bez przeliczania i bez skracania tez.
function blad(kod: string, komunikat: string, status: number) {
  return NextResponse.json({ ok: false, kod, error: komunikat }, { status });
}

// Jedno wyszukiwanie to linia i powołania każdego orzeczenia na liście (do 12): 13 wywołań. Limit 12 odrzucał
// ostatnie już przy pierwszym wyszukiwaniu (09.10.2026). Liczą się wyłącznie zapytania do bazy, nie odpowiedzi z pamięci.
const OKNO_MS = 60_000;
const LIMIT_NA_OKNO = 40;
const ruch = new Map<string, number[]>();

function przekroczonyLimit(ip: string, teraz: number): boolean {
  const wpisy = (ruch.get(ip) || []).filter((t) => teraz - t < OKNO_MS);
  if (wpisy.length >= LIMIT_NA_OKNO) return true;
  wpisy.push(teraz);
  ruch.set(ip, wpisy);
  if (ruch.size > 5000) {
    for (const [k, v] of ruch) if (v.every((t) => teraz - t > OKNO_MS)) ruch.delete(k);
  }
  return false;
}

const zaDuzo = () => blad("za_duzo_zapytan", "Za dużo zapytań. Odczekaj chwilę.", 429);

const PAMIEC_MS = 10 * 60_000;
const pamiec = new Map<string, { czas: number; dane: unknown }>();

// Sprzątanie przy każdym zapisie (obu trybów): wcześniej powołania zapisywały bez niego.
function zapamietaj(klucz: string, teraz: number, dane: unknown): void {
  pamiec.set(klucz, { czas: teraz, dane });
  if (pamiec.size > 300) {
    for (const [k, v] of pamiec) if (teraz - v.czas > PAMIEC_MS) pamiec.delete(k);
  }
}

function adres(req: NextRequest): string {
  const rzeczywisty = req.headers.get("x-real-ip");
  if (rzeczywisty) return rzeczywisty.trim();
  const f = req.headers.get("x-forwarded-for") || "";
  const czlony = f.split(",").map((x) => x.trim()).filter(Boolean);
  return czlony.length ? czlony[czlony.length - 1] : "nieznany";
}

export async function POST(req: NextRequest) {
  if (!zrodloDozwolone(req.headers.get("origin"))) {
    return blad("niedozwolone_zrodlo", "Niedozwolone żądanie", 403);
  }
  if (!(await czyZalogowany())) {
    return blad("wymagane_konto", "Wyszukiwarka bazy wymaga konta", 401);
  }

  const ip = adres(req);
  const teraz = Date.now();

  let body: { zapytanie?: string; sygnatura?: string; id?: number; tryb?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return blad("zle_zadanie", "Nieprawidłowe żądanie", 400);
  }

  const zapytanie = String(body.zapytanie || "").trim();
  if (zapytanie.length > MAKS_ZNAKOW_ZAPYTANIA) {
    return blad("za_dlugie_zapytanie", `Zapytanie jest zbyt długie (najwyżej ${MAKS_ZNAKOW_ZAPYTANIA} znaków). Skróć je.`, 400);
  }
  const tryb = String(body.tryb || "linia");

  if (tryb === "powolania") {
    // Number(null) i Number("") dają 0, a 0 przechodziło Number.isFinite i zasłaniało podaną sygnaturę.
    const surowe = Number(body.id);
    const id = Number.isInteger(surowe) && surowe > 0 ? surowe : null;
    const sygnatura = String(body.sygnatura || "").trim().slice(0, 60);
    if (id === null && !sygnatura) {
      return blad("zle_zadanie", "Podaj identyfikator albo sygnaturę orzeczenia.", 400);
    }
    const klucz = `p:${id ?? sygnatura}:${zapytanie.toLowerCase()}`;
    const zapamietane = pamiec.get(klucz);
    if (zapamietane && teraz - zapamietane.czas < PAMIEC_MS) {
      return NextResponse.json({ ok: true, wynik: zapamietane.dane, zPamieci: true });
    }
    if (przekroczonyLimit(ip, teraz)) return zaDuzo();
    const wynik = await pobierzPowolania(id !== null ? { id } : { sygnatura }, zapytanie);
    if (!wynik) {
      return blad("baza_niedostepna", "Baza prawa chwilowo nie odpowiada. Spróbuj ponownie.", 503);
    }
    zapamietaj(klucz, teraz, wynik);
    return NextResponse.json({ ok: true, wynik });
  }

  if (zapytanie.length < 3) {
    return blad("za_krotkie_zapytanie", "Wpisz co najmniej trzy znaki.", 400);
  }
  const klucz = `l:${zapytanie.toLowerCase()}`;
  const zapamietane = pamiec.get(klucz);
  if (zapamietane && teraz - zapamietane.czas < PAMIEC_MS) {
    return NextResponse.json({ ok: true, wynik: zapamietane.dane, zPamieci: true });
  }
  if (przekroczonyLimit(ip, teraz)) return zaDuzo();
  const wynik = await pobierzLinieOrzecznicza(zapytanie);
  if (!wynik) {
    return blad("baza_niedostepna", "Linii orzeczniczej nie udało się policzyć. Spróbuj ponownie.", 503);
  }
  zapamietaj(klucz, teraz, wynik);
  return NextResponse.json({ ok: true, wynik });
}
