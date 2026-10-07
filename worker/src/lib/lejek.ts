import type { Env } from "../index";

/**
 * Zdarzenia lejka zapisywane przez sam Worker i serwer witryny. Są anonimowe
 * (identyfikatorem jest numer sprawy, bez adresu e-mail), a przeglądarka nie może
 * ich wysłać: POST /track przyjmuje je wyłącznie z sekretem serwera. Dzięki temu lejek
 * pokazuje prawdziwy ruch niezależnie od zgody na cookies analityczne — do 07.10.2026
 * case_created i result_viewed nie wysyłał nikt, a checkout_* tylko po zgodzie.
 */
export const ZDARZENIA_SERWERA: ReadonlySet<string> = new Set([
  "case_created",              // Worker: POST /cases
  "checkout_session_created",  // witryna: sesja Stripe powstała
  "case_paid",                 // Worker: webhook potwierdził płatność
  "result_viewed",             // Worker: pierwsze wydanie wyniku (raz na sprawę)
]);

/** Zapis zdarzenia; pomiar nigdy nie blokuje klienta, więc błąd bazy jest połykany. */
export async function zapiszZdarzenieLejka(
  env: Env,
  event: string,
  sid: string | null,
  props: Record<string, unknown> = {},
): Promise<void> {
  try {
    await env.DB.prepare(
      "INSERT INTO funnel_events (event, session_id, props, created_at) VALUES (?, ?, ?, ?)"
    ).bind(event, sid ? sid.slice(0, 64) : null, JSON.stringify(props).slice(0, 1000), Date.now()).run();
  } catch (blad) {
    console.error(`Lejek: zapis ${event} nieudany:`, blad);
  }
}

/** Jak wyżej, ale tylko jeśli dla tej sprawy takiego zdarzenia jeszcze nie ma (np. result_viewed przy odpytywaniu). */
export async function zapiszZdarzenieRazNaSprawe(
  env: Env,
  event: string,
  sprawa: string,
  props: Record<string, unknown> = {},
): Promise<void> {
  try {
    await env.DB.prepare(
      `INSERT INTO funnel_events (event, session_id, props, created_at)
       SELECT ?, ?, ?, ?
       WHERE NOT EXISTS (SELECT 1 FROM funnel_events WHERE event = ? AND session_id = ?)`
    ).bind(event, sprawa.slice(0, 64), JSON.stringify(props).slice(0, 1000), Date.now(), event, sprawa.slice(0, 64)).run();
  } catch (blad) {
    console.error(`Lejek: zapis ${event} nieudany:`, blad);
  }
}
