// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

/** Wylogowanie (UI08): `null` tylko po potwierdzeniu 2xx, w przeciwnym razie komunikat błędu. */
export async function wylogujWWorkerze(): Promise<string | null> {
  try {
    const res = await fetch(`${WORKER_URL}/auth/logout`, { method: "POST", credentials: "include" });
    if (res.ok) return null;
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    return d.error || "Nie udało się wylogować. Spróbuj ponownie.";
  } catch {
    return "Brak połączenia z serwerem — nie wylogowano. Spróbuj ponownie.";
  }
}
