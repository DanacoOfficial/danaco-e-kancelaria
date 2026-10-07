// Zdarzenia lejka zapisywane przez serwer witryny, niezależnie od zgody na cookies
// analityczne (przeglądarkowe checkout_* wychodzą tylko po zgodzie, więc ruch w kasie
// był zaniżony). Zdarzenie jest anonimowe: identyfikatorem jest numer sprawy. Worker
// przyjmuje je tylko z sekretem serwera (POST /track, ZDARZENIA_SERWERA).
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
    // Pomiar nigdy nie blokuje sprzedaży.
  }
}
