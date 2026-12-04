// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextResponse, type NextRequest } from "next/server";
import { BrakPisma, SprawaUsunieta, dokumentPdf, odpowiedzPdf, przygotujDokumenty, type RodzajDokumentu } from "./dokumenty-pdf";
import { dostepZ, pobierzWynikSprawy } from "./wynik-sprawy";

// Wspólna obsługa tras /api/raport, /api/pismo i /api/dokumenty: dostęp tokenem sprawy
// albo sesją właściciela, wynik z Workera, PDF z generatora (przez pamięć podręczną).
export async function wydajDokument(req: NextRequest, rodzaj: RodzajDokumentu, id: unknown, token: unknown): Promise<Response> {
  const dostep = dostepZ(id, token);
  if (!dostep) return NextResponse.json({ error: "Nieprawidłowy identyfikator sprawy" }, { status: 400 });
  const odczyt = await pobierzWynikSprawy(req, dostep.id, dostep.token);
  if (!odczyt.ok) return NextResponse.json({ error: odczyt.error }, { status: odczyt.status });
  try {
    return odpowiedzPdf(await dokumentPdf(rodzaj, dostep.id, odczyt.wynik, odczyt.danePisma));
  } catch (err) {
    if (err instanceof BrakPisma) {
      return NextResponse.json({ error: "Wynik tej analizy nie zawiera pisma procesowego" }, { status: 404 });
    }
    if (err instanceof SprawaUsunieta) {
      return NextResponse.json({ error: "Sprawa została usunięta" }, { status: 410 });
    }
    console.error(`Dokument ${rodzaj} PDF nieudany:`, err);
    return NextResponse.json({ error: "Nie udało się przygotować pliku PDF. Spróbuj ponownie za chwilę." }, { status: 503 });
  }
}

export async function przygotujPoDostepie(req: NextRequest, id: unknown, token: unknown): Promise<Response> {
  const dostep = dostepZ(id, token);
  if (!dostep) return NextResponse.json({ error: "Nieprawidłowy identyfikator sprawy" }, { status: 400 });
  const odczyt = await pobierzWynikSprawy(req, dostep.id, dostep.token);
  if (!odczyt.ok) return NextResponse.json({ error: odczyt.error }, { status: odczyt.status });
  const stan = await przygotujDokumenty(dostep.id, odczyt.wynik, odczyt.danePisma);
  return NextResponse.json(stan, { headers: { "Cache-Control": "no-store" } });
}
