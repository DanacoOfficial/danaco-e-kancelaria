import { cookies, headers } from "next/headers";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

/**
 * Nagłówki zapytania serwera witryny do Workera w imieniu odwiedzającego: ciasteczko sesji oraz X-Real-IP (Caddy)
 * z sekretem. Bez adresu Worker liczy limit zapytań na adres serwera witryny, wspólny dla wszystkich klientów.
 */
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

/** Czy odwiedzajacy ma wazna sesje — rozstrzyga Worker (podpisane ciasteczko). */
export async function czyZalogowany(): Promise<boolean> {
  const naglowki = await naglowkiSesji();
  if (!naglowki) return false;
  try {
    const res = await fetch(`${WORKER_URL}/auth/stan`, {
      headers: naglowki,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return false;
    const d = (await res.json()) as { zalogowany?: boolean };
    return !!d.zalogowany;
  } catch {
    return false;
  }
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
