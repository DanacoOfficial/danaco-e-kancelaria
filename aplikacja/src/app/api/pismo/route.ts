import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { nazwaPliku, pismoDocx } from "@/lib/pismo-dokument";
import { wydajDokument } from "@/lib/trasa-dokumentu";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// PDF pisma składa generator z wyniku sprawy pobranego tokenem (zawsze dostępny).
// DOCX do edycji zostaje opcją dodatkową i powstaje z treści widocznej na ekranie.
const MAX_ZNAKOW = 60_000;

const Docx = z.object({
  format: z.literal("docx"),
  pismo: z.object({
    rodzaj: z.string().trim().min(1).max(200),
    petitum: z.string().max(MAX_ZNAKOW),
    uzasadnienie: z.string().max(MAX_ZNAKOW),
    podpis_section: z.string().max(2000).nullish(),
  }),
});

const Pdf = z.object({ format: z.literal("pdf"), id: z.string(), token: z.string().nullish() });

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  return wydajDokument(req, "pismo", p.get("id"), p.get("token"));
}

export async function POST(req: NextRequest) {
  let dane: unknown;
  try {
    dane = await req.json();
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe dane" }, { status: 400 });
  }
  const pdf = Pdf.safeParse(dane);
  if (pdf.success) return wydajDokument(req, "pismo", pdf.data.id, pdf.data.token);

  const docx = Docx.safeParse(dane);
  if (!docx.success) {
    return NextResponse.json({ error: "Nieprawidłowe dane pisma" }, { status: 400 });
  }
  try {
    const plik = await pismoDocx(docx.data.pismo);
    return new NextResponse(new Uint8Array(plik), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${nazwaPliku(docx.data.pismo, "docx")}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Generowanie pisma DOCX nieudane:", err);
    return NextResponse.json({ error: "Nie udało się przygotować pliku" }, { status: 500 });
  }
}
