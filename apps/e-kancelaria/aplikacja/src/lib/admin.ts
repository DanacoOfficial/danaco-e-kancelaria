// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { cookies } from "next/headers";
import { naglowkiWorkera } from "./sesja";

// Dostęp do administracji rozstrzyga rola zapisana w bazie (users.rola), sprawdzana zawsze przez Workera.
// ADMIN_EMAILE działa wyłącznie dla konta bez roli w odpowiedzi; jawna rola inna niż „admin” odmawia.
const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export function decyzjaAdministratora(
  konto: { email?: string; rola?: string | null },
  rozruch: readonly string[],
): string | null {
  const email = (konto.email || "").toLowerCase();
  if (!email) return null;
  if (konto.rola === "admin") return email;
  if (typeof konto.rola === "string" && konto.rola.trim() !== "") return null;
  return rozruch.includes(email) ? email : null;
}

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
      headers: await naglowkiWorkera(naglowek),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    return decyzjaAdministratora((await res.json()) as { email?: string; rola?: string | null }, rozruch);
  } catch {
    return null;
  }
}
