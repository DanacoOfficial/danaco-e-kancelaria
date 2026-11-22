// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Dziennik zdarzeń Workera (07.10.2026): wpis JSON na zdarzenie biznesowe i błąd, do Workers Logs
 * i do tabeli D1 `dziennik_zdarzen` z retencją. Bez danych osobowych: sprawa skrócona do 8 znaków,
 * pola przechodzą przez filtr.
 */

import type { Env } from "../index";

export type Poziom = "info" | "warn" | "error";

export type PolaZdarzenia = Record<string, unknown>;

/** Limit zapisów do D1 na minutę w instancji; nadwyżka tylko w Workers Logs. */
const ZAPISY_NA_MINUTE = 120;
let oknoZapisow = { minuta: 0, liczba: 0 };

/** Retencja D1: info 30 dni, ostrzeżenia i błędy 180 dni. */
export const RETENCJA_INFO_DNI = 30;
export const RETENCJA_BLEDOW_DNI = 180;

const POLA_ZAKAZANE = new Set([
  "email", "adres", "to", "token", "access_token", "answers", "odpowiedzi", "imie", "nazwisko",
  "telefon", "tresc", "html", "wynik", "result", "pliki", "haslo", "sekret", "ip",
]);

const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;

/** Tekst bez adresów e-mail, tokenów, numerów i adresów IP, przycięty do `limit`. */
export function bezDanychOsobowych(tekst: unknown, limit = 200): string {
  return String(tekst ?? "")
    .slice(0, 2000)
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[adres]")
    .replace(/\b(?:Bearer|Basic)\s+[\w.~+/=-]+/gi, "[sekret]")
    .replace(/\b(?:sk|pk|rk|whsec|re|cs|pi|pm)_(?:live|test)?_?[A-Za-z0-9]{8,}/g, "[sekret]")
    .replace(/([?&](?:token|access_token|key|sig|signature)=)[^&\s]+/gi, "$1[sekret]")
    .replace(UUID, (id) => `${id.slice(0, 8)}…`)
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, "[ip]")
    .replace(/\b[0-9a-f:]{2,}:[0-9a-f:]{2,}\b/gi, "[ip]")
    .replace(/\+?\d[\d\s-]{7,}\d/g, "[numer]")
    .replace(/\b[A-Za-z0-9_-]{32,}\b/g, "[token]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limit);
}

/** Sprawa w dzienniku: pierwsze 8 znaków identyfikatora. */
export function skrotSprawy(id: unknown): string | null {
  const tekst = typeof id === "string" ? id.trim() : "";
  return tekst ? tekst.slice(0, 8) : null;
}

/** Tylko pola proste o bezpiecznych nazwach; teksty przechodzą przez filtr. */
export function czystePola(pola: PolaZdarzenia): Record<string, string | number | boolean | null> {
  const wynik: Record<string, string | number | boolean | null> = {};
  for (const [klucz, wartosc] of Object.entries(pola)) {
    if (!/^[a-z][a-z0-9_]{0,29}$/.test(klucz) || POLA_ZAKAZANE.has(klucz) || klucz === "sprawa") continue;
    if (wartosc === null || typeof wartosc === "boolean") wynik[klucz] = wartosc;
    else if (typeof wartosc === "number") wynik[klucz] = Number.isFinite(wartosc) ? wartosc : null;
    else if (typeof wartosc === "string") wynik[klucz] = bezDanychOsobowych(wartosc, 160);
  }
  return wynik;
}

export interface WpisDziennika {
  t: string;
  poziom: Poziom;
  zdarzenie: string;
  sprawa: string | null;
  kod: string | null;
  czas_ms: number | null;
  [pole: string]: unknown;
}

export function zbudujWpis(zdarzenie: string, poziom: Poziom, pola: PolaZdarzenia, teraz = Date.now()): WpisDziennika {
  const czyste = czystePola(pola);
  const { kod, czas_ms, ...reszta } = czyste;
  return {
    ...reszta,
    t: new Date(teraz).toISOString(),
    poziom,
    zdarzenie: zdarzenie.slice(0, 60),
    sprawa: skrotSprawy(pola.sprawa),
    kod: kod === undefined || kod === null ? null : String(kod).slice(0, 80),
    czas_ms: typeof czas_ms === "number" ? Math.round(czas_ms) : null,
  };
}

function wolnyZapis(teraz: number): boolean {
  const minuta = Math.floor(teraz / 60_000);
  if (oknoZapisow.minuta !== minuta) oknoZapisow = { minuta, liczba: 0 };
  return ++oknoZapisow.liczba <= ZAPISY_NA_MINUTE;
}

async function zapiszDoD1(db: D1Database, wpis: WpisDziennika, teraz: number): Promise<void> {
  const { t: _t, poziom, zdarzenie, sprawa, kod, czas_ms, ...reszta } = wpis;
  const szczegoly = Object.keys(reszta).length ? JSON.stringify(reszta).slice(0, 1000) : null;
  try {
    await db.prepare(
      "INSERT INTO dziennik_zdarzen (created_at, poziom, zdarzenie, sprawa, kod, czas_ms, szczegoly) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).bind(teraz, poziom, zdarzenie, sprawa, kod, czas_ms, szczegoly).run();
  } catch (przyczyna) {
    // Brak tabeli przed migracją albo awaria D1 nie przerywa obsługi żądania.
    console.error({ zdarzenie: "dziennik.zapis_nieudany", opis: bezDanychOsobowych((przyczyna as Error)?.message, 120) });
  }
}

/** Zapisuje zdarzenie do Workers Logs i D1; zwraca obietnicę zapisu, która nigdy nie jest odrzucona. */
export function zapiszZdarzenie(
  env: Pick<Env, "DB">,
  nazwa: string,
  pola: PolaZdarzenia = {},
  poziom: Poziom = "info",
): Promise<void> {
  const teraz = Date.now();
  const wpis = zbudujWpis(nazwa, poziom, pola, teraz);
  (poziom === "error" ? console.error : poziom === "warn" ? console.warn : console.log)(wpis);
  if (!env.DB || !wolnyZapis(teraz)) return Promise.resolve();
  const zapis = zapiszDoD1(env.DB, wpis, teraz);
  return zapis;
}

/** Wyjątek jako zdarzenie `blad.<zrodlo>`: nazwa i skrócony komunikat, bez śladu stosu. */
export function blad(
  env: Pick<Env, "DB"> & { ctx?: ExecutionContext },
  zrodlo: string,
  przyczyna: unknown,
  pola: PolaZdarzenia = {},
): Promise<void> {
  const e = przyczyna as { name?: string; message?: string } | undefined;
  return zapiszZdarzenie(env, `blad.${zrodlo}`, {
    ...pola,
    kod: e?.name || typeof przyczyna,
    opis: e?.message ?? (typeof przyczyna === "string" ? przyczyna : ""),
  }, "error");
}

/** Ścieżka bez identyfikatorów i zapytania: `/cases/<uuid>` → `/cases/:id`. */
export function wzorzecSciezki(sciezka: string): string {
  return sciezka.split("?")[0]
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ":id")
    .replace(/\/[A-Za-z0-9_-]{24,}/g, "/:klucz")
    .slice(0, 80);
}

/** Retencja: usuwa stare wpisy i zwraca liczby usuniętych. */
export async function usunStareZdarzenia(env: Pick<Env, "DB">, teraz = Date.now()): Promise<{ info: number; bledy: number }> {
  const dzien = 24 * 60 * 60 * 1000;
  const info = await env.DB.prepare("DELETE FROM dziennik_zdarzen WHERE poziom = 'info' AND created_at < ?")
    .bind(teraz - RETENCJA_INFO_DNI * dzien).run();
  const bledy = await env.DB.prepare("DELETE FROM dziennik_zdarzen WHERE poziom != 'info' AND created_at < ?")
    .bind(teraz - RETENCJA_BLEDOW_DNI * dzien).run();
  return { info: info.meta?.changes ?? 0, bledy: bledy.meta?.changes ?? 0 };
}

/** Zeruje limit zapisów (testy). */
export function zerujLimitZapisow(): void {
  oknoZapisow = { minuta: 0, liczba: 0 };
}
