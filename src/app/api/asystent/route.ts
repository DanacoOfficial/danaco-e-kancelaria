import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MOST_URL = process.env.MOST_URL || "http://127.0.0.1:3100";
const MAX_PYTANIE = 1500;
const MAX_HISTORIA = 6;

// Punkt publiczny bez logowania, a za nim konto abonamentowe — limit jest tu
// zabezpieczeniem kosztowym, nie ozdobą. Okno przesuwne w pamięci procesu:
// wystarczy, bo aplikacja chodzi jako jeden proces na jednym serwerze.
const OKNO_MS = 60_000;
const LIMIT_NA_OKNO = 6;
const LIMIT_DZIENNY = 40;
const ruch = new Map<string, number[]>();
const dzienny = new Map<string, { dzien: string; ile: number }>();

function adres(req: NextRequest): string {
  const f = req.headers.get("x-forwarded-for") || "";
  return (f.split(",")[0] || req.headers.get("x-real-ip") || "nieznany").trim();
}

function poLimicie(ip: string): string | null {
  const teraz = Date.now();
  const wpisy = (ruch.get(ip) || []).filter((t) => teraz - t < OKNO_MS);
  if (wpisy.length >= LIMIT_NA_OKNO) return "Za dużo pytań w krótkim czasie. Spróbuj za chwilę.";
  wpisy.push(teraz);
  ruch.set(ip, wpisy);

  const dzien = new Date().toISOString().slice(0, 10);
  const d = dzienny.get(ip);
  const stan = d && d.dzien === dzien ? d : { dzien, ile: 0 };
  if (stan.ile >= LIMIT_DZIENNY) return "Wyczerpany dzienny limit rozmowy z asystentem. Napisz przez formularz kontaktowy.";
  stan.ile += 1;
  dzienny.set(ip, stan);

  if (ruch.size > 5000) {
    for (const [k, v] of ruch) if (v.every((t) => teraz - t > OKNO_MS)) ruch.delete(k);
  }
  return null;
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin") || "";
  const wlasny = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";
  if (origin && !origin.startsWith(wlasny)) {
    return NextResponse.json({ ok: false, error: "Niedozwolone żądanie" }, { status: 403 });
  }

  const blokada = poLimicie(adres(req));
  if (blokada) return NextResponse.json({ ok: false, error: blokada }, { status: 429 });

  let body: { pytanie?: string; historia?: unknown; strona?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Nieprawidłowe żądanie" }, { status: 400 });
  }

  const pytanie = String(body.pytanie || "").trim().slice(0, MAX_PYTANIE);
  if (!pytanie) return NextResponse.json({ ok: false, error: "Puste pytanie" }, { status: 400 });

  const historia = Array.isArray(body.historia)
    ? (body.historia as Array<{ rola?: string; tresc?: string }>)
        .slice(-MAX_HISTORIA)
        .map((w) => ({
          rola: w?.rola === "uzytkownik" ? "uzytkownik" : "asystent",
          tresc: String(w?.tresc || "").slice(0, 500),
        }))
    : [];

  const sekret = process.env.MOST_SEKRET;
  if (!sekret) {
    return NextResponse.json({ ok: false, error: "Asystent chwilowo niedostępny" }, { status: 503 });
  }

  const ladunek = JSON.stringify({ pytanie, historia, strona: String(body.strona || "").slice(0, 120) });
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
