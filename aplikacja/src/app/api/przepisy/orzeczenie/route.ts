import { NextRequest, NextResponse } from "next/server";
import { pobierzPelneOrzeczenie } from "@/lib/przepisy";
import { czyZalogowany } from "@/lib/sesja";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Doczytywanie pelnej tresci orzeczenia dla karty wyniku. Osobna trasa,
// bo uzasadnienia miewaja dziesiatki tysiecy znakow i nie moga obciazac
// kazdego wyszukiwania — ale gdy uzytkownik je otworzy, dostaje CALOSC.

// Jednolity kształt błędu strefy prawa — ten sam co w trasie `szukaj`:
// { ok:false, kod:<slug>, error:<zdanie po polsku> }.
function blad(kod: string, komunikat: string, status: number) {
  return NextResponse.json({ ok: false, kod, error: komunikat }, { status });
}

const PAMIEC_MS = 10 * 60_000;
const pamiec = new Map<string, { czas: number; dane: unknown }>();

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin") || "";
  const wlasny = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";
  if (origin && !origin.startsWith(wlasny)) {
    return blad("niedozwolone_zrodlo", "Niedozwolone żądanie", 403);
  }

  if (!(await czyZalogowany())) {
    return blad("wymagane_konto", "Odczyt orzeczenia wymaga konta", 401);
  }
  let body: { id?: number; sygnatura?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return blad("zle_zadanie", "Nieprawidłowe żądanie", 400);
  }
  const id = Number(body.id) || undefined;
  const sygnatura = String(body.sygnatura || "").trim().slice(0, 120) || undefined;
  if (!id && !sygnatura) {
    return blad("brak_wskazania", "Brak wskazania orzeczenia", 400);
  }

  const klucz = id ? `id:${id}` : `sy:${sygnatura}`;
  const teraz = Date.now();
  const z = pamiec.get(klucz);
  if (z && teraz - z.czas < PAMIEC_MS) {
    return NextResponse.json({ ok: true, orzeczenie: z.dane, zPamieci: true });
  }

  const orzeczenie = await pobierzPelneOrzeczenie(id ? { id } : { sygnatura });
  if (!orzeczenie || !orzeczenie.znaleziono) {
    return blad("nie_pobrano", "Nie udało się pobrać treści orzeczenia.", 502);
  }
  // Treść niekompletna nie jest błędem trasy — jest stanem, o którym karta
  // ma powiedzieć wprost. Ucięcie w milczeniu byłoby wadą, nie oszczędnością.
  pamiec.set(klucz, { czas: teraz, dane: orzeczenie });
  if (pamiec.size > 100) {
    for (const [k, v] of pamiec) if (teraz - v.czas > PAMIEC_MS) pamiec.delete(k);
  }
  return NextResponse.json({ ok: true, orzeczenie });
}
