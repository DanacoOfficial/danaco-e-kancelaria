import { cookies } from "next/headers";

/**
 * Dostęp do zaplecza statystycznego.
 *
 * Lista adresów w zmiennej ADMIN_EMAILE (rozdzielone przecinkami). Sprawdzenie
 * idzie zawsze przez Worker — ciasteczko sesji jest podpisane po jego stronie,
 * więc witryna nie ufa niczemu, co przyszło od przeglądarki.
 */
const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export async function adresAdministratora(): Promise<string | null> {
  const dozwolone = (process.env.ADMIN_EMAILE || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (!dozwolone.length) return null;

  const ciastka = await cookies();
  const naglowek = ciastka.toString();
  if (!naglowek) return null;

  try {
    const res = await fetch(`${WORKER_URL}/users/me`, {
      headers: { Cookie: naglowek },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const d = (await res.json()) as { email?: string };
    const email = (d.email || "").toLowerCase();
    return email && dozwolone.includes(email) ? email : null;
  } catch {
    return null;
  }
}
