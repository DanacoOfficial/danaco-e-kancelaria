import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Omowienie idzie do Workera, a nie do silnika CLI. Silnik uruchamia Claude Code
// na kazde wywolanie i sam start przekracza limit 45 s przeznaczony na omowienie
// — sprawdzone 03.09.2026: osiem trafien konczylo sie kodem przekroczony_czas.
// Wywolanie Haiku wprost odpowiada w okolo trzy sekundy.
const WORKER_URL = process.env.WORKER_URL || "https://api.e-kancelaria.app";
const OKNO_MS = 60_000;
const LIMIT = 10;
const ruch = new Map<string, number[]>();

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
  const origin = req.headers.get("origin") || "";
  const wlasny = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";
  if (origin && !origin.startsWith(wlasny)) {
    return NextResponse.json({ ok: false, error: "Niedozwolone żądanie" }, { status: 403 });
  }

  const ip = adres(req);
  const teraz = Date.now();
  const wpisy = (ruch.get(ip) || []).filter((tt) => teraz - tt < OKNO_MS);
  if (wpisy.length >= LIMIT) {
    return NextResponse.json({ ok: false, error: "Za dużo pytań. Odczekaj chwilę." }, { status: 429 });
  }
  wpisy.push(teraz);
  ruch.set(ip, wpisy);

  let body: { zapytanie?: string; trafienia?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Nieprawidłowe żądanie" }, { status: 400 });
  }

  const zapytanie = String(body.zapytanie || "").trim().slice(0, 300);
  if (zapytanie.length < 3) {
    return NextResponse.json({ ok: false, error: "Za krótkie zapytanie" }, { status: 400 });
  }

  const trafienia: Trafienie[] = Array.isArray(body.trafienia)
    ? (body.trafienia as Array<Record<string, unknown>>).slice(0, 12).map((w) => ({
        typ: String(w?.typ ?? "").slice(0, 20),
        etykieta: String(w?.etykieta ?? "").slice(0, 120),
        migawka: String(w?.migawka ?? "").slice(0, 280),
      }))
    : [];

  const sekret = process.env.WORKER_SECRET;
  if (!sekret) {
    return NextResponse.json({ ok: false, error: "Asystent chwilowo niedostępny" }, { status: 503 });
  }

  const przerwij = new AbortController();
  const zegar = setTimeout(() => przerwij.abort(), 30_000);
  try {
    const res = await fetch(`${WORKER_URL}/internal/lex-omowienie`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Worker-Secret": sekret,
      },
      body: JSON.stringify({ zapytanie, trafienia }),
      signal: przerwij.signal,
    });
    const dane = (await res.json().catch(() => ({}))) as { ok?: boolean; omowienie?: string };
    if (!res.ok || !dane.ok || !dane.omowienie) {
      return NextResponse.json({ ok: false, error: "Asystent chwilowo niedostępny" }, { status: 503 });
    }
    return NextResponse.json({ ok: true, odpowiedz: dane.omowienie });
  } catch {
    return NextResponse.json({ ok: false, error: "Asystent nie odpowiedział na czas" }, { status: 504 });
  } finally {
    clearTimeout(zegar);
  }
}
