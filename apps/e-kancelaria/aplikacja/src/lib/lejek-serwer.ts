// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Zdarzenia lejka z serwera witryny (anonimowe, z sekretem serwera do POST /track).
const WORKER_URL = process.env.WORKER_URL || process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export async function wyslijZdarzenieLejka(
  event: string,
  sprawa: string,
  props: Record<string, unknown> = {},
  adresKlienta?: string | null,
): Promise<void> {
  const sekret = process.env.WORKER_SECRET;
  if (!sekret) return;
  const naglowki: Record<string, string> = { "Content-Type": "application/json", "X-Worker-Secret": sekret };
  if (adresKlienta) naglowki["X-Klient-IP"] = adresKlienta;
  try {
    await fetch(`${WORKER_URL}/track`, {
      method: "POST",
      headers: naglowki,
      body: JSON.stringify({ event, sid: sprawa, props }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Pomiar nie blokuje sprzedaży.
  }
}
