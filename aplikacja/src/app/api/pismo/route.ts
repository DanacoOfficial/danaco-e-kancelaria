import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { nazwaPliku, pismoDocx, pismoPdf } from "@/lib/pismo-dokument";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Tresc pisma przychodzi z przegladarki, bo wynik jest juz u klienta (pobrany
// tokenem sprawy z Workera). Trasa nie czyta bazy — sklada dokument z tego, co
// klient widzi na ekranie. Ochrona CSRF po naglowku Origin jest w middleware.
const MAX_ZNAKOW = 60_000;

const Wejscie = z.object({
  format: z.enum(["docx", "pdf"]),
  pismo: z.object({
    rodzaj: z.string().trim().min(1).max(200),
    petitum: z.string().max(MAX_ZNAKOW),
    uzasadnienie: z.string().max(MAX_ZNAKOW),
    podpis_section: z.string().max(2000).nullish(),
  }),
});

export async function POST(req: NextRequest) {
  let dane: unknown;
  try {
    dane = await req.json();
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe dane" }, { status: 400 });
  }
  const wynik = Wejscie.safeParse(dane);
  if (!wynik.success) {
    return NextResponse.json({ error: "Nieprawidłowe dane pisma" }, { status: 400 });
  }
  const { format, pismo } = wynik.data;

  try {
    if (format === "docx") {
      const plik = await pismoDocx(pismo);
      return new NextResponse(new Uint8Array(plik), {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="${nazwaPliku(pismo, "docx")}"`,
          "Cache-Control": "no-store",
        },
      });
    }
    const plik = await pismoPdf(pismo);
    return new NextResponse(new Uint8Array(plik), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${nazwaPliku(pismo, "pdf")}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Generowanie pisma nieudane:", err);
    return NextResponse.json({ error: "Nie udało się przygotować pliku" }, { status: 500 });
  }
}
