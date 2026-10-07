import { cookies, headers } from "next/headers";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

/** Czy odwiedzajacy ma wazna sesje — rozstrzyga Worker (podpisane ciasteczko). */
export async function czyZalogowany(): Promise<boolean> {
  const sesja = (await cookies()).get("ek_session")?.value;
  if (!sesja) return false;
  const naglowek = `ek_session=${sesja}`;
  // X-Real-IP (Caddy) + sekret: Worker liczy limit per odwiedzający, nie per serwer.
  const h = await headers();
  const naglowki: Record<string, string> = { Cookie: naglowek };
  const ip = h.get("x-real-ip");
  if (ip && process.env.WORKER_SECRET) {
    naglowki["X-Klient-IP"] = ip;
    naglowki["X-Worker-Secret"] = process.env.WORKER_SECRET;
  }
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
