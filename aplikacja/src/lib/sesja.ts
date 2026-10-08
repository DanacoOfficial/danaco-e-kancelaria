import { cookies, headers } from "next/headers";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

async function naglowkiSesji(): Promise<Record<string, string> | null> {
  const sesja = (await cookies()).get("ek_session")?.value;
  if (!sesja) return null;
  // X-Real-IP (Caddy) + sekret: Worker liczy limit per odwiedzający, nie per serwer.
  const h = await headers();
  const naglowki: Record<string, string> = { Cookie: `ek_session=${sesja}` };
  const ip = h.get("x-real-ip");
  if (ip && process.env.WORKER_SECRET) {
    naglowki["X-Klient-IP"] = ip;
    naglowki["X-Worker-Secret"] = process.env.WORKER_SECRET;
  }
  return naglowki;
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
