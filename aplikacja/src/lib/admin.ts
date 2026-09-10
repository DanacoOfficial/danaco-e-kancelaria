import { cookies } from "next/headers";

/**
 * Dostep do sekcji administracji.
 *
 * Rozstrzyga **rola zapisana w bazie** (`users.rola = "admin"`). Wykaz adresow
 * w ADMIN_EMAILE zostaje wylacznie jako rozruch: konta administracyjne, ktore
 * nie zalozyly jeszcze wpisu w bazie, wchodza po adresie. Gdy kazde bedzie
 * mialo rekord z rola, zmienna mozna usunac.
 *
 * Sprawdzenie idzie zawsze przez Workera — ciasteczko sesji jest podpisane po
 * jego stronie, wiec witryna nie ufa niczemu, co przyszlo od przegladarki.
 */
const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export async function adresAdministratora(): Promise<string | null> {
  const rozruch = (process.env.ADMIN_EMAILE || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const ciastka = await cookies();
  const naglowek = ciastka.toString();
  if (!naglowek) return null;

  try {
    const res = await fetch(`${WORKER_URL}/users/me`, {
      headers: { Cookie: naglowek },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const d = (await res.json()) as { email?: string; rola?: string };
    const email = (d.email || "").toLowerCase();
    if (!email) return null;
    if (d.rola === "admin") return email;
    return rozruch.includes(email) ? email : null;
  } catch {
    return null;
  }
}
