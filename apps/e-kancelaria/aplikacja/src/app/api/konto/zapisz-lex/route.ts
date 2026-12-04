// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { pobierzJednostke, segmentDoKlucza } from "@/app/repozytorium/przepisy-proxy";
import { jednostkaCzytelnie, wpisPoSkrocie } from "@/data/przepisy";
import { kartaOrzeczenia } from "@/lib/repozytorium-lex";
import { nazwaPlikuOrzeczenia, orzeczeniePdf } from "@/lib/orzeczenie-pdf";
import { dokumentLexPdf, nazwaPlikuLex, tekstNotatki, type DokumentLex } from "@/lib/zapis-lex";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const adresWorkera = () => process.env.WORKER_URL || process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

const Zadanie = z.discriminatedUnion("rodzaj", [
  z.object({ rodzaj: z.literal("jednostka"), akt: z.string().min(1).max(200), numer: z.string().min(1).max(40), forma: z.enum(["notatka", "pdf"]) }),
  z.object({ rodzaj: z.literal("orzeczenie"), id: z.number().int().positive(), forma: z.enum(["notatka", "pdf"]) }),
]);

type Wynik = { dokument: DokumentLex; pdf: () => Promise<{ plik: Uint8Array; nazwa: string }> };

async function zJednostki(akt: string, numer: string): Promise<Wynik | null> {
  const klucz = segmentDoKlucza(akt);
  const j = await pobierzJednostke(klucz, numer);
  if (!j) return null;
  const nazwaAktu = j.aktNazwa || wpisPoSkrocie(j.aktSkrot || klucz)?.nazwa || klucz;
  const dokument: DokumentLex = {
    tytul: `Art. ${jednostkaCzytelnie(j.numer, j.numerKanon)} ${j.aktSkrot || ""}`.trim(),
    metryka: [nazwaAktu, j.publikator, j.cytat ? `Postać do cytowania: ${j.cytat}` : null].filter(Boolean).join(" · "),
    sekcje: [...(j.tytul ? [{ tekst: j.tytul }] : []), { tekst: j.tekst }],
    zrodlo: { rodzaj: "przepis", akt: klucz, numer, etykieta: `${j.aktSkrot || klucz} art. ${jednostkaCzytelnie(j.numer, j.numerKanon)}` },
  };
  return { dokument, pdf: async () => ({ plik: await dokumentLexPdf(dokument), nazwa: nazwaPlikuLex(dokument) }) };
}

async function zOrzeczenia(id: number): Promise<Wynik | null> {
  const karta = await kartaOrzeczenia(id);
  const o = karta?.orzeczenie;
  if (!karta || !o) return null;
  const doPdf = {
    sygnatura: o.sygnatura, danacoSygnatura: o.danaco_sygnatura, sad: o.sad_pelny || o.sad, rodzaj: o.rodzaj,
    dataWyroku: o.data_wyroku, dziedzina: o.dziedzina, teza: o.teza, tekst: karta.tekst,
  };
  const dokument: DokumentLex = {
    tytul: o.sygnatura,
    metryka: [o.sad_pelny || o.sad, o.rodzaj, o.data_wyroku, o.dziedzina].filter(Boolean).join(" · "),
    sekcje: [
      ...(o.teza ? [{ naglowek: "Teza", tekst: o.teza }] : []),
      ...(karta.tekst ? [{ naglowek: "Uzasadnienie", tekst: karta.tekst }] : []),
    ],
    zrodlo: { rodzaj: "orzeczenie", id: String(id), etykieta: o.sygnatura },
  };
  return { dokument, pdf: async () => ({ plik: await orzeczeniePdf(doPdf), nazwa: nazwaPlikuOrzeczenia(doPdf) }) };
}

/**
 * Zapis treści z bazy Danaco LEX w przestrzeni konta: przepis albo orzeczenie, jako notatka albo PDF.
 * Treść pobiera serwer witryny; Worker sprawdza sesję konta i limit przestrzeni planu.
 */
export async function POST(request: NextRequest) {
  const ciasteczko = request.cookies.get("ek_session")?.value;
  if (!ciasteczko) return NextResponse.json({ error: "Zaloguj się, aby zapisywać treści w przestrzeni konta.", kod: "wymagane_konto" }, { status: 401 });

  const wejscie = Zadanie.safeParse(await request.json().catch(() => null));
  if (!wejscie.success) return NextResponse.json({ error: "Nieprawidłowe żądanie." }, { status: 400 });
  const d = wejscie.data;

  const zrodlo = d.rodzaj === "jednostka" ? await zJednostki(d.akt, d.numer) : await zOrzeczenia(d.id);
  if (!zrodlo) return NextResponse.json({ error: "Nie znaleziono tej pozycji w bazie." }, { status: 404 });

  const naglowki: Record<string, string> = { Cookie: `ek_session=${ciasteczko}` };
  const ip = request.headers.get("x-real-ip");
  if (ip && process.env.WORKER_SECRET) {
    naglowki["X-Klient-IP"] = ip;
    naglowki["X-Worker-Secret"] = process.env.WORKER_SECRET;
  }

  try {
    let res: Response;
    if (d.forma === "notatka") {
      res = await fetch(`${adresWorkera()}/konto/notatki`, {
        method: "POST",
        headers: { ...naglowki, "Content-Type": "application/json" },
        body: JSON.stringify({ tytul: zrodlo.dokument.tytul, tresc: tekstNotatki(zrodlo.dokument), zrodlo: zrodlo.dokument.zrodlo }),
        signal: AbortSignal.timeout(15_000),
      });
    } else {
      const { plik, nazwa } = await zrodlo.pdf();
      const fd = new FormData();
      fd.append("file", new File([new Uint8Array(plik)], nazwa, { type: "application/pdf" }));
      fd.append("rodzaj", "eksport-lex");
      fd.append("zrodlo", JSON.stringify(zrodlo.dokument.zrodlo));
      res = await fetch(`${adresWorkera()}/konto/pliki`, { method: "POST", headers: naglowki, body: fd, signal: AbortSignal.timeout(30_000) });
    }
    const dane = (await res.json().catch(() => ({}))) as { error?: string; kod?: string; id?: string };
    if (!res.ok) return NextResponse.json({ error: dane.error || "Nie udało się zapisać w przestrzeni konta.", kod: dane.kod }, { status: res.status });
    return NextResponse.json({ ok: true, id: dane.id });
  } catch (blad) {
    console.error("Zapis treści LEX w przestrzeni konta nieudany:", blad instanceof Error ? blad.message : String(blad));
    return NextResponse.json({ error: "Nie udało się zapisać w przestrzeni konta. Spróbuj ponownie." }, { status: 503 });
  }
}
