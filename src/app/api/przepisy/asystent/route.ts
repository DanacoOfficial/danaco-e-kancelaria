import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MOST_URL = process.env.MOST_URL || "http://127.0.0.1:3100";
const OKNO_MS = 60_000;
const LIMIT = 10;
const ruch = new Map<string, number[]>();

function adres(req: NextRequest): string {
  const f = req.headers.get("x-forwarded-for") || "";
  return (f.split(",")[0] || req.headers.get("x-real-ip") || "nieznany").trim();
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

  const sekret = process.env.MOST_SEKRET;
  if (!sekret) {
    return NextResponse.json({ ok: false, error: "Asystent chwilowo niedostępny" }, { status: 503 });
  }

  const ladunek = JSON.stringify({ tryb: "wyszukiwanie", pytanie: zapytanie, trafienia });
  const znacznik = Math.floor(Date.now() / 1000).toString();
  const podpis = createHmac("sha256", sekret).update(`${znacznik}.${ladunek}`, "utf8").digest("hex");

  const przerwij = new AbortController();
  const zegar = setTimeout(() => przerwij.abort(), 55_000);
  try {
    const res = await fetch(`${MOST_URL}/asystent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Worker-Timestamp": znacznik,
        "X-Worker-Signature": podpis,
      },
      body: ladunek,
      signal: przerwij.signal,
    });
    const dane = (await res.json().catch(() => ({}))) as { ok?: boolean; odpowiedz?: string };
    if (!res.ok || !dane.ok || !dane.odpowiedz) {
      return NextResponse.json({ ok: false, error: "Asystent chwilowo niedostępny" }, { status: 503 });
    }
    return NextResponse.json({ ok: true, odpowiedz: dane.odpowiedz });
  } catch {
    return NextResponse.json({ ok: false, error: "Asystent nie odpowiedział na czas" }, { status: 504 });
  } finally {
    clearTimeout(zegar);
  }
}
