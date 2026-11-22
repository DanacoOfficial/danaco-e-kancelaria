// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Env } from "../index";

/**
 * Anonimowe dzienne liczniki lejka (decyzja właściciela z 12.10.2026): działają także bez zgody na cookies.
 * Zapisujemy wyłącznie liczbę zdarzeń w dobie UTC wg zdarzenia, kanału i kampanii wejścia oraz kroku/pakietu —
 * bez identyfikatora sesji, adresu IP, adresu strony i identyfikatora kliknięcia reklamy.
 */
export const ZDARZENIA_LICZNIKA: ReadonlySet<string> = new Set([
  "wejscie", "start_kreatora", "krok", "wybor_pakietu", "przejscie_do_kasy", "zakup",
]);

export const KANALY_LICZNIKA: ReadonlySet<string> = new Set(["ads", "kampania", "organic", "odsylacz", "bezposrednio"]);

// Kampania: tylko znaki bezpieczne (numer albo krótka nazwa utm); krok: numer kroku albo identyfikator pakietu.
const BEZPIECZNY = /^[a-z0-9._-]{1,40}$/;

export interface WpisLicznika {
  zdarzenie: string;
  kanal: string;
  kampania: string;
  krok: string;
}

function czysty(wartosc: unknown): string {
  const s = typeof wartosc === "string" ? wartosc.toLowerCase() : "";
  return BEZPIECZNY.test(s) ? s : "-";
}

/** Wpis z białej listy; null, gdy zdarzenie nie należy do lejka. Kanał spoza listy to „-”. */
export function wpisLicznika(surowe: unknown): WpisLicznika | null {
  if (!surowe || typeof surowe !== "object") return null;
  const p = surowe as Record<string, unknown>;
  const zdarzenie = typeof p.zdarzenie === "string" ? p.zdarzenie : "";
  if (!ZDARZENIA_LICZNIKA.has(zdarzenie)) return null;
  const kanal = typeof p.kanal === "string" && KANALY_LICZNIKA.has(p.kanal) ? p.kanal : "-";
  return { zdarzenie, kanal, kampania: czysty(p.kampania), krok: czysty(p.krok) };
}

export function dzienUtc(teraz = Date.now()): string {
  return new Date(teraz).toISOString().slice(0, 10);
}

/** Zwiększa licznik o 1. Pomiar nie blokuje obsługi: błąd bazy jest połykany. */
export async function zliczLejek(env: Env, wpis: WpisLicznika, teraz = Date.now()): Promise<boolean> {
  try {
    await env.DB.prepare(
      `INSERT INTO lejek_dzienny (dzien, zdarzenie, kanal, kampania, krok, liczba) VALUES (?, ?, ?, ?, ?, 1)
       ON CONFLICT(dzien, zdarzenie, kanal, kampania, krok) DO UPDATE SET liczba = liczba + 1`,
    ).bind(dzienUtc(teraz), wpis.zdarzenie, wpis.kanal, wpis.kampania, wpis.krok).run();
    return true;
  } catch (blad) {
    console.error(`Licznik lejka: zapis ${wpis.zdarzenie} nieudany:`, blad);
    return false;
  }
}
