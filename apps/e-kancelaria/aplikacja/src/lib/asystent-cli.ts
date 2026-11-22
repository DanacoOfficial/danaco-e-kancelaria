// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Czat i omówienie trafień przez Claude Code CLI (127.0.0.1:8792, `/asystent`).
 * Od 07.10.2026 API Anthropic jest nieaktywne, więc droga przez Workera zawodzi.
 * Bez `ASYSTENT_CLI_URL` i `ASYSTENT_CLI_SEKRET` trasy wracają do Workera.
 */

const ADRES = process.env.ASYSTENT_CLI_URL || "";
const SEKRET = process.env.ASYSTENT_CLI_SEKRET || "";

// Bieg asystenta w CLI trwa najwyżej 45 s (ENGINE_ASYSTENT_CZAS).
export const LIMIT_ASYSTENTA_CLI_MS = 55_000;

export function asystentCliWlaczony(): boolean {
  return Boolean(ADRES && SEKRET);
}

export interface ZadanieAsystenta {
  pytanie: string;
  historia?: Array<{ rola: string; tresc: string }>;
  strona?: string;
  tryb?: "czat" | "wyszukiwanie";
  trafienia?: Array<{ typ: string; etykieta: string; migawka: string }>;
}

export interface OdpowiedzAsystenta {
  ok: boolean;
  status: number;
  odpowiedz?: string;
  kod?: string;
  model?: string;
}

export async function zapytajAsystentaCli(zadanie: ZadanieAsystenta, sygnal: AbortSignal): Promise<OdpowiedzAsystenta> {
  const res = await fetch(`${ADRES}/asystent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Engine-Secret": SEKRET },
    body: JSON.stringify(zadanie),
    signal: sygnal,
    cache: "no-store",
  });
  const dane = (await res.json().catch(() => ({}))) as { ok?: boolean; odpowiedz?: string; kod?: string; model?: string };
  return {
    ok: res.ok && !!dane.ok && !!dane.odpowiedz,
    status: res.status,
    odpowiedz: dane.odpowiedz,
    kod: dane.kod,
    model: dane.model,
  };
}
