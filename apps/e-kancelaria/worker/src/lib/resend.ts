// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Resend API — wrapper do wysyłki emaili transakcyjnych.
 * Docs: https://resend.com/docs/api-reference/emails/send-email
 */

import { zapiszZdarzenie, blad as bladDziennika } from "./dziennik";

const RESEND_API = "https://api.resend.com/emails";
const FROM_DEFAULT = "e-kancelaria.app <no-reply@e-kancelaria.app>";
// Wiadomosci wychodza z adresu no-reply, a FAQ i szablony kaza „odpowiedziec na maila”
// (faktura, trzy pytania w cenie) — odpowiedz musi trafic do obslugi, nie w prozno.
export const REPLY_TO_DEFAULT = "support@e-kancelaria.app";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
  headers?: Record<string, string>;
}

/**
 * Wysylka z zapisem do dziennika poczty. Niepowodzenie jest widoczne w zapleczu,
 * a nie tylko w console.error. Zwraca to samo, co sendEmail.
 */
export async function wyslijPoczte(
  env: { DB: D1Database; RESEND_API_KEY: string },
  rodzaj: string,
  input: SendEmailInput,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const wynik = await sendEmail(env.RESEND_API_KEY, input);
  try {
    await env.DB.prepare(
      "INSERT INTO poczta_dziennik (rodzaj, adres, ok, blad, resend_id, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(
      rodzaj,
      input.to,
      wynik.ok ? 1 : 0,
      wynik.ok ? null : wynik.error.slice(0, 300),
      wynik.ok ? wynik.id : null,
      Date.now(),
    ).run();
  } catch (e) {
    await bladDziennika(env, "poczta_dziennik", e, { rodzaj });
  }
  await (wynik.ok
    ? zapiszZdarzenie(env, "poczta.wyslana", { kod: rodzaj })
    : zapiszZdarzenie(env, "poczta.nieudana", { kod: rodzaj, opis: wynik.error }, "error"));
  return wynik;
}

export async function sendEmail(
  apiKey: string,
  input: SendEmailInput,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!apiKey) return { ok: false, error: "Missing RESEND_API_KEY" };

  try {
    const resp = await fetch(RESEND_API, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: input.from || FROM_DEFAULT,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        reply_to: input.replyTo || REPLY_TO_DEFAULT,
        headers: input.headers,
      }),
    });

    if (!resp.ok) {
      const text = await resp.text();
      return { ok: false, error: `Resend ${resp.status}: ${text.slice(0, 300)}` };
    }
    const data = (await resp.json()) as { id: string };
    return { ok: true, id: data.id };
  } catch (e) {
    return { ok: false, error: `Resend fetch failed: ${(e as Error).message}` };
  }
}
