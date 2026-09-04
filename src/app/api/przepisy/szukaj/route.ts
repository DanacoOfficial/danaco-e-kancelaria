import { NextRequest, NextResponse } from "next/server";
import { szukajWBazie } from "@/lib/przepisy";
import { czyZalogowany } from "@/lib/sesja";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Wyszukiwanie idzie po bazie 3,1 mln orzeczeń — jedno zapytanie to realna
// praca po stronie danaco-data. Limit chroni bazę, nie użytkownika.
const OKNO_MS = 60_000;
const LIMIT_NA_OKNO = 20;
const ruch = new Map<string, number[]>();

// Powtorzone zapytanie w krotkim czasie obsluguje pamiec, nie baza.
const PAMIEC_MS = 5 * 60_000;
const pamiec = new Map<string, { czas: number; dane: unknown }>();

function adres(req: NextRequest): string {
  // nginx wpisuje X-Real-IP z adresu polaczenia; pierwszy element X-Forwarded-For
  // podaje sam klient, wiec limit dalo sie obejsc dowolna wartoscia naglowka.
  const rzeczywisty = req.headers.get("x-real-ip");
  if (rzeczywisty) return rzeczywisty.trim();
  const f = req.headers.get("x-forwarded-for") || "";
  const czlony = f.split(",").map((x) => x.trim()).filter(Boolean);
  return czlony.length ? czlony[czlony.length - 1] : "nieznany";
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin") || "";
  const wlasny = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";
  if (origin && !origin.startsWith(wlasny)) {
    return NextResponse.json({ ok: false, error: "Niedozwolone żądanie" }, { status: 403 });
  }

  // Baza Danaco LEX jest bezplatna, ale po rejestracji. Bramka stoi tutaj,
  // a nie tylko w interfejsie: sam widok da sie ominac, punkt dostepowy nie.
  // Strony przepisow i artykulow zostaja publiczne — to 73 adresy w mapie
  // witryny i zamkniecie ich wypchneloby witryne z wyszukiwarki.
  if (!(await czyZalogowany())) {
    return NextResponse.json(
      { ok: false, error: "Wyszukiwarka bazy wymaga konta", kod: "wymagane_konto" },
      { status: 401 },
    );
  }

  const ip = adres(req);
  const teraz = Date.now();
  const wpisy = (ruch.get(ip) || []).filter((t) => teraz - t < OKNO_MS);
  if (wpisy.length >= LIMIT_NA_OKNO) {
    return NextResponse.json(
      { ok: false, error: "Za dużo zapytań. Odczekaj chwilę." },
      { status: 429 },
    );
  }
  wpisy.push(teraz);
  ruch.set(ip, wpisy);
  if (ruch.size > 5000) {
    for (const [k, v] of ruch) if (v.every((t) => teraz - t > OKNO_MS)) ruch.delete(k);
  }

  let body: { zapytanie?: string; limit?: number };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Nieprawidłowe żądanie" }, { status: 400 });
  }

  const zapytanie = String(body.zapytanie || "").trim().slice(0, 300);
  if (zapytanie.length < 3) {
    return NextResponse.json(
      { ok: false, error: "Wpisz co najmniej trzy znaki." },
      { status: 400 },
    );
  }

  const limit = Math.min(Math.max(Number(body.limit) || 10, 3), 25);

  const klucz = `${zapytanie.toLowerCase()}|${limit}`;
  const zapamietane = pamiec.get(klucz);
  if (zapamietane && teraz - zapamietane.czas < PAMIEC_MS) {
    return NextResponse.json({ ok: true, wynik: zapamietane.dane, zPamieci: true });
  }

  const wynik = await szukajWBazie(zapytanie, limit);
  if (!wynik) {
    return NextResponse.json(
      { ok: false, error: "Baza prawa chwilowo nie odpowiada. Spróbuj ponownie." },
      { status: 503 },
    );
  }
  pamiec.set(klucz, { czas: teraz, dane: wynik });
  if (pamiec.size > 300) {
    for (const [k, v] of pamiec) if (teraz - v.czas > PAMIEC_MS) pamiec.delete(k);
  }
  return NextResponse.json({ ok: true, wynik });
}
