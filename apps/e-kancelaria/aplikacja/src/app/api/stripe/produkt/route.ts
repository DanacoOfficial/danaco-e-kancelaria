// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { parametrySesjiProduktu, type DaneSesjiProduktu } from "@/lib/stripe-produkty";
import { kluczIdempotencji, sesjaKasy } from "../idempotencja";

export const runtime = "nodejs";

const adresWorkera = () => process.env.WORKER_URL || "https://api.e-kancelaria.app";

const Zadanie = z.object({
  zamowienieId: z.uuid(),
  token: z.string().regex(/^[0-9a-f]{64}$/),
});

interface OdpowiedzWorkera extends DaneSesjiProduktu {
  ok: boolean;
  kod?: string;
}

/** Odpowiedź 409 Workera niesie kod przyczyny; każdy kod ma własny komunikat dla klienta. */
const KOMUNIKATY_KONFLIKTU: Record<string, string> = {
  juz_oplacone: "To zamówienie zostało już opłacone. Stan znajdziesz na stronie zamówienia.",
  ma_abonament: "Dla tego adresu e-mail trwa już inny zakup abonamentu (albo planu konta) lub jest on aktywny. "
    + "Dokończ płatność w otwartej kasie albo spróbuj ponownie za 45 minut.",
  platnosc_w_toku: "Płatność za to zamówienie jest w trakcie rozliczenia. Stan znajdziesz na stronie zamówienia.",
  rabat_niedostepny: "Rabat z listy oczekujących został już wykorzystany albo wygasł. Odśwież stronę, aby zobaczyć aktualną cenę.",
};

const KOMUNIKAT_KONFLIKTU_NEUTRALNY = "Nie można teraz otworzyć płatności za to zamówienie. Odśwież stronę.";

/**
 * Przejście do płatności za zamówienie produktu. Kwota, waluta i nazwa pozycji idą z Workera
 * (zamówienie zapisane po złożeniu zgód), więc przeglądarka nie może ich zmienić.
 */
export async function POST(request: NextRequest) {
  const klucz = process.env.STRIPE_SECRET_KEY;
  const sekret = process.env.WORKER_SECRET;
  if (!klucz || !sekret) return NextResponse.json({ error: "Brak konfiguracji płatności" }, { status: 500 });

  let zadanie: z.infer<typeof Zadanie>;
  try {
    const wynik = Zadanie.safeParse(await request.json());
    if (!wynik.success) return NextResponse.json({ error: "Nieprawidłowe zamówienie." }, { status: 400 });
    zadanie = wynik.data;
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe zamówienie." }, { status: 400 });
  }

  let dane: OdpowiedzWorkera;
  try {
    const res = await fetch(
      `${adresWorkera()}/internal/produkty/zamowienie/${zadanie.zamowienieId}?token=${zadanie.token}`,
      { headers: { "X-Worker-Secret": sekret }, cache: "no-store", signal: AbortSignal.timeout(8000) },
    );
    dane = (await res.json().catch(() => ({}))) as OdpowiedzWorkera;
    if (res.status === 409) {
      return NextResponse.json({ error: KOMUNIKATY_KONFLIKTU[dane.kod ?? ""] ?? KOMUNIKAT_KONFLIKTU_NEUTRALNY }, { status: 409 });
    }
    if (!res.ok || !dane.ok) return NextResponse.json({ error: "Nie znaleziono zamówienia." }, { status: 404 });
  } catch {
    return NextResponse.json({ error: "System zamówień chwilowo niedostępny. Spróbuj ponownie." }, { status: 503 });
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";
  const parametry = parametrySesjiProduktu(dane, { origin, token: zadanie.token, faktury: process.env.STRIPE_FAKTURY === "1" });
  try {
    // Ponowienie tego samego zamówienia w tej samej rezerwacji daje tę samą sesję Stripe (PŁ-01).
    const { ok, sesja } = await sesjaKasy(klucz, parametry, kluczIdempotencji("produkt", parametry));
    if (!ok || !sesja.url) {
      console.error("Checkout produktu: Stripe odmówił:", sesja.error?.message);
      return NextResponse.json({ error: "Nie udało się utworzyć sesji płatności. Spróbuj ponownie." }, { status: 502 });
    }
    return NextResponse.json({ url: sesja.url });
  } catch (err) {
    console.error("Checkout produktu:", err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: "Wystąpił błąd serwera. Spróbuj ponownie." }, { status: 500 });
  }
}
