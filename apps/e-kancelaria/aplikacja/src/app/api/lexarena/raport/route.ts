// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";
import { pdfRaportuLexArena, type DaneRaportuLexArena } from "@/lib/lexarena-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const adresWorkera = () => process.env.WORKER_URL || "https://api.e-kancelaria.app";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Raport sesji LexArena w PDF: dostęp tokenem zamówienia (jak strona sesji), dane z Workera, skład w generatorze. */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const sekret = process.env.WORKER_SECRET;
  if (!UUID.test(id) || !/^[0-9a-f]{64}$/.test(token)) {
    return NextResponse.json({ error: "Nieprawidłowy odsyłacz" }, { status: 400 });
  }
  if (!sekret) return NextResponse.json({ error: "Brak konfiguracji" }, { status: 500 });
  try {
    const res = await fetch(`${adresWorkera()}/internal/lexarena/raport/${id}?token=${token}`, {
      headers: { "X-Worker-Secret": sekret }, cache: "no-store", signal: AbortSignal.timeout(10_000),
    });
    const dane = (await res.json().catch(() => ({}))) as Partial<DaneRaportuLexArena> & { ok?: boolean };
    if (res.status === 404) return NextResponse.json({ error: "Nie znaleziono raportu" }, { status: 404 });
    // Odmowa Workera (dostęp wygasł, odwołany albo inny token) nie jest stanem „raport niegotowy”:
    // 409 zachęcał do ponawiania pobrania, którego Worker i tak nie wyda.
    if (res.status === 401 || res.status === 403 || res.status === 410) {
      return NextResponse.json({ error: "Dostęp do tej sesji LexArena wygasł albo odsyłacz jest nieprawidłowy." }, { status: 403 });
    }
    if (!res.ok || !dane.ok || !dane.raport) return NextResponse.json({ error: "Raport nie jest jeszcze gotowy" }, { status: 409 });
    const plik = await pdfRaportuLexArena(dane as DaneRaportuLexArena);
    return new Response(Buffer.from(plik), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="raport_lexarena_${id.slice(0, 8)}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("Raport LexArena PDF nieudany:", err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: "Nie udało się przygotować pliku PDF. Spróbuj ponownie za chwilę." }, { status: 503 });
  }
}
