import { cookies } from "next/headers";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

/**
 * Czy odwiedzajacy ma wazna sesje.
 *
 * Rozstrzyga Worker — ciasteczko jest podpisane po jego stronie, wiec witryna
 * nie ufa niczemu, co przyszlo od przegladarki. Uzywane tam, gdzie dostep
 * wymaga konta: wyszukiwarka bazy Danaco LEX jest bezplatna, ale po rejestracji.
 */
export async function czyZalogowany(): Promise<boolean> {
  const ciastka = await cookies();
  const naglowek = ciastka.toString();
  if (!naglowek) return false;
  try {
    const res = await fetch(`${WORKER_URL}/auth/stan`, {
      headers: { Cookie: naglowek },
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
