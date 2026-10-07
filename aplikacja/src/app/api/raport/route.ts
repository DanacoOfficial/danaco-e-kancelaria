import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { nazwaPlikuRaportu, raportPdf, type WynikDoRaportu } from "@/lib/raport-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

// Wynik czytamy z Workera tym samym dostępem co strona wyniku (token sprawy
// albo sesja właściciela), więc raport nie złoży treści podanej z zewnątrz.
const Wejscie = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{8,128}$/),
  token: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/).nullish(),
});

export async function POST(req: NextRequest) {
  let dane: unknown;
  try {
    dane = await req.json();
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe dane" }, { status: 400 });
  }
  const wejscie = Wejscie.safeParse(dane);
  if (!wejscie.success) {
    return NextResponse.json({ error: "Nieprawidłowy identyfikator sprawy" }, { status: 400 });
  }
  const { id, token } = wejscie.data;

  const naglowki: Record<string, string> = {};
  const sesja = req.cookies.get("ek_session")?.value;
  if (sesja) naglowki.Cookie = `ek_session=${sesja}`;
  const ip = req.headers.get("x-real-ip");
  if (ip && process.env.WORKER_SECRET) {
    naglowki["X-Klient-IP"] = ip;
    naglowki["X-Worker-Secret"] = process.env.WORKER_SECRET;
  }

  let wynik: WynikDoRaportu;
  try {
    const adres = `${WORKER_URL}/cases/${encodeURIComponent(id)}${token ? `?token=${encodeURIComponent(token)}` : ""}`;
    const res = await fetch(adres, { headers: naglowki, cache: "no-store", signal: AbortSignal.timeout(15_000) });
    if (res.status === 401 || res.status === 403 || res.status === 404) {
      return NextResponse.json({ error: "Brak dostępu do wyniku tej sprawy" }, { status: res.status });
    }
    if (!res.ok) throw new Error(`Worker ${res.status}`);
    const sprawa = (await res.json()) as { status?: string; result?: WynikDoRaportu };
    if (sprawa.status !== "completed" || !sprawa.result) {
      return NextResponse.json({ error: "Wynik analizy nie jest jeszcze gotowy" }, { status: 409 });
    }
    wynik = sprawa.result;
  } catch (err) {
    console.error("Raport PDF: odczyt wyniku nieudany:", err);
    return NextResponse.json({ error: "Nie udało się pobrać wyniku" }, { status: 502 });
  }

  try {
    const plik = await raportPdf(wynik, id);
    return new NextResponse(new Uint8Array(plik), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${nazwaPlikuRaportu(id)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Generowanie raportu nieudane:", err);
    return NextResponse.json({ error: "Nie udało się przygotować pliku" }, { status: 500 });
  }
}
