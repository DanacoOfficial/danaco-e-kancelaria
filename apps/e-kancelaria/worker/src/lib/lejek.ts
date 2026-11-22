// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Env } from "../index";

/** Zdarzenia lejka z Workera i serwera witryny: anonimowe, tylko z sekretem w POST /track. */
export const ZDARZENIA_SERWERA: ReadonlySet<string> = new Set([
  "case_created", "checkout_session_created", "case_paid", "result_viewed",
]);

/** Pomiar nie blokuje klienta: błąd bazy jest połykany. */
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

/** Jak wyżej, ale tylko gdy sprawa nie ma jeszcze takiego zdarzenia (result_viewed). */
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
