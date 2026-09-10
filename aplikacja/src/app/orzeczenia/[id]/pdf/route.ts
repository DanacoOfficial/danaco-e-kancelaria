import { NextRequest, NextResponse } from "next/server";
import { czyZalogowany } from "@/lib/sesja";
import { kartaOrzeczenia } from "@/lib/repozytorium-lex";
import { orzeczeniePdf, nazwaPlikuOrzeczenia, type OrzeczenieDoPdf } from "@/lib/orzeczenie-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Eksport orzeczenia do PDF (§ 7). Ta sama bramka konta co karta orzeczenia. */
export async function GET(_req: NextRequest, kontekst: { params: Promise<{ id: string }> }) {
  const { id } = await kontekst.params;
  const numer = Number(id);
  if (!Number.isInteger(numer) || numer < 1) {
    return NextResponse.json({ ok: false, kod: "zly_identyfikator" }, { status: 400 });
  }
  // Odnośnik otwiera przeglądarka, więc brak konta nie może skończyć się
  // surowym JSON-em (§ 8) — prowadzimy na logowanie z powrotem do orzeczenia.
  if (!(await czyZalogowany())) {
    const powrot = encodeURIComponent(`/orzeczenia/${numer}`);
    return NextResponse.redirect(
      new URL(`/zaloguj?powrot=${powrot}`, process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app"),
      302,
    );
  }
  const karta = await kartaOrzeczenia(numer);
  if (!karta?.orzeczenie) {
    return NextResponse.json({ ok: false, kod: "brak_orzeczenia" }, { status: 404 });
  }
  const o = karta.orzeczenie;
  const dane: OrzeczenieDoPdf = {
    sygnatura: o.sygnatura,
    danacoSygnatura: o.danaco_sygnatura,
    sad: o.sad_pelny || o.sad,
    rodzaj: o.rodzaj,
    dataWyroku: o.data_wyroku,
    dziedzina: o.dziedzina,
    teza: o.teza,
    tekst: karta.tekst,
  };
  try {
    const plik = await orzeczeniePdf(dane);
    return new NextResponse(new Uint8Array(plik), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${nazwaPlikuOrzeczenia(dane)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (blad) {
    console.error("Eksport orzeczenia do PDF nieudany:", blad);
    return NextResponse.json({ ok: false, kod: "blad_eksportu" }, { status: 500 });
  }
}
