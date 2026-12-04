// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { cookies, headers } from "next/headers";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

/** Ciasteczko sesji oraz X-Real-IP (Caddy) z sekretem: Worker liczy limit zapytań per klient, nie per serwer witryny. */
export async function naglowkiWorkera(ciasteczko: string): Promise<Record<string, string>> {
  const naglowki: Record<string, string> = { Cookie: ciasteczko };
  const ip = (await headers()).get("x-real-ip");
  if (ip && process.env.WORKER_SECRET) {
    naglowki["X-Klient-IP"] = ip;
    naglowki["X-Worker-Secret"] = process.env.WORKER_SECRET;
  }
  return naglowki;
}

async function naglowkiSesji(): Promise<Record<string, string> | null> {
  const sesja = (await cookies()).get("ek_session")?.value;
  return sesja ? naglowkiWorkera(`ek_session=${sesja}`) : null;
}

/** Odczyt konta z komponentu serwerowego (panel); null przy braku sesji, odmowie albo awarii. */
export async function zWorkera<T>(sciezka: string, ciasteczko: string): Promise<T | null> {
  try {
    const res = await fetch(`${WORKER_URL}${sciezka}`, { headers: await naglowkiWorkera(ciasteczko), cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export type StanZalogowania = "tak" | "nie" | "nieznany";

/**
 * Stan sesji odwiedzającego rozstrzyga Worker (podpisane ciasteczko). 401/403 albo brak ciasteczka to „nie”;
 * 429, 5xx, wyjątek sieci albo nieczytelna odpowiedź to „nieznany” – nie wolno wtedy zapraszać do logowania.
 */
export async function stanZalogowania(): Promise<StanZalogowania> {
  const naglowki = await naglowkiSesji();
  if (!naglowki) return "nie";
  try {
    const res = await fetch(`${WORKER_URL}/auth/stan`, {
      headers: naglowki,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 401 || res.status === 403) return "nie";
    if (!res.ok) return "nieznany";
    const d = (await res.json()) as { zalogowany?: boolean };
    return d.zalogowany ? "tak" : "nie";
  } catch {
    return "nieznany";
  }
}

/** Czy odwiedzający ma ważną sesję; zachowane dla zgodności (stan nieznany liczy się jak brak sesji). */
export async function czyZalogowany(): Promise<boolean> {
  return (await stanZalogowania()) === "tak";
}

/** Identyfikator konta zweryfikowany przez Workera; null bez ważnej sesji albo przy awarii. */
export async function uzytkownikSesji(): Promise<string | null> {
  const naglowki = await naglowkiSesji();
  if (!naglowki) return null;
  try {
    const res = await fetch(`${WORKER_URL}/users/me`, {
      headers: naglowki,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const d = (await res.json()) as { id?: unknown };
    return typeof d.id === "string" && d.id ? d.id : null;
  } catch {
    return null;
  }
}
