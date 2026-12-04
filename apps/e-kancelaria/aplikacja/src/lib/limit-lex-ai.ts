// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { cookies, headers } from "next/headers";

// Zapytania wyszukiwarki AI bazy LEX (asystent, rozmowa) zużywają limit tygodniowy planu konta albo
// dokupione zapytania i kredyty. Rozliczenie prowadzi Worker (sesja konta + sekret witryny); przelicznik
// kredytów zna wyłącznie Worker, więc tu nie ma żadnej liczby kredytów.

const adresWorkera = () => process.env.WORKER_URL || process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export type WynikZuzycia =
  /** `zwroc` oddaje zapytanie, gdy asystent nie odpowiedział; działa także po zakończeniu obsługi żądania (strumień). */
  | { ok: true; id: string; zwroc: () => Promise<void> }
  | { ok: false; status: number; kod: string; komunikat: string };

async function naglowkiWorkera(): Promise<Record<string, string> | null> {
  const sesja = (await cookies()).get("ek_session")?.value;
  const sekret = process.env.WORKER_SECRET;
  if (!sesja || !sekret) return null;
  const naglowki: Record<string, string> = {
    "Content-Type": "application/json", Cookie: `ek_session=${sesja}`, "X-Worker-Secret": sekret,
  };
  const ip = (await headers()).get("x-real-ip");
  if (ip) naglowki["X-Klient-IP"] = ip;
  return naglowki;
}

/**
 * Zużycie jednego zapytania przed wywołaniem modelu. Niedostępny Worker oznacza odmowę: bez rozliczenia
 * zapytanie AI nie jest wykonywane.
 */
export async function zuzyjZapytanieAi(trasa: string): Promise<WynikZuzycia> {
  const naglowki = await naglowkiWorkera();
  if (!naglowki) {
    return (await cookies()).get("ek_session")
      ? { ok: false, status: 503, kod: "asystent_niedostepny", komunikat: "Asystent chwilowo niedostępny" }
      : { ok: false, status: 401, kod: "wymagane_konto", komunikat: "Wyszukiwarka z asystentem wymaga konta" };
  }
  try {
    const res = await fetch(`${adresWorkera()}/internal/lex-ai/zuzyj`, {
      method: "POST", headers: naglowki, body: JSON.stringify({ trasa }), cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    const d = (await res.json().catch(() => ({}))) as { ok?: boolean; id?: string; kod?: string; error?: string };
    if (res.ok && d.ok && d.id) {
      const id = d.id;
      return { ok: true, id, zwroc: () => zwrot(id, naglowki) };
    }
    if (res.status === 401) return { ok: false, status: 401, kod: "wymagane_konto", komunikat: "Wyszukiwarka z asystentem wymaga konta" };
    if (res.status === 402) {
      return {
        ok: false, status: 402, kod: d.kod || "limit_wyczerpany",
        komunikat: d.error || "Limit zapytań do wyszukiwarki z asystentem został wykorzystany. Dokup zapytania w panelu konta.",
      };
    }
    return { ok: false, status: 503, kod: "asystent_niedostepny", komunikat: "Asystent chwilowo niedostępny" };
  } catch {
    return { ok: false, status: 503, kod: "asystent_niedostepny", komunikat: "Asystent chwilowo niedostępny" };
  }
}

/** Zwrot zapytania z nagłówkami zebranymi przy zużyciu. Błąd zwrotu nie przerywa obsługi żądania. */
async function zwrot(id: string, naglowki: Record<string, string>): Promise<void> {
  try {
    await fetch(`${adresWorkera()}/internal/lex-ai/zwrot`, {
      method: "POST", headers: naglowki, body: JSON.stringify({ id }), cache: "no-store", signal: AbortSignal.timeout(8000),
    });
  } catch {
    console.error("Zwrot zapytania wyszukiwarki AI nieudany:", id);
  }
}
