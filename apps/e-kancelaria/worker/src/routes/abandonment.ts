// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Porzucone zgłoszenia: wpis tylko ze zgodą na przypomnienie, jedno przypomnienie po 23 h (cron 09:00 UTC)
 * z odsyłaczem rezygnacji; po zakupie status 'recovered', wpisy starsze niż 30 dni usuwane.
 */

import { templateAbandonmentRecovery } from "../lib/email-templates";
import { wyslijPoczte } from "../lib/resend";
import { rowneStalyCzas, sha256Hex } from "../lib/auth";
import type { Env } from "../index";
import { zapiszZdarzenie, blad as bladDziennika } from "../lib/dziennik";

const RETENCJA_MS = 30 * 24 * 60 * 60 * 1000;

interface RegisterRequest {
  email: string;
  categoryId?: string | null;
  subtypeId?: string | null;
  planId?: string | null;
  step?: number;
  caseId?: string | null;
  zgoda?: boolean;
}

/** Czytelne polskie etykiety kategorii — duplikat z Next.js żeby Worker był standalone. */
const CATEGORY_LABELS: Record<string, string> = {
  "pismo-sad": "pismo z sądu",
  "umowa-podpis": "umowa do podpisu",
  "sprawa-umowa": "sprawa z umową",
  "rozwod": "sprawa rozwodowa",
  "windykacja": "windykacja",
  "wyrok-odwolanie": "odwołanie od wyroku",
  "podejrzany": "sprawa karna",
  "praca": "prawo pracy",
  "firma": "sprawa firmowa",
  "spadek": "sprawa spadkowa",
  "konsument": "sprawa konsumencka",
  "inne": "sprawa prawna",
};

/**
 * POST /abandonment/register — UPSERT rekordu abandonment, tylko ze zgodą.
 */
/** Adres powrotu do kreatora: kategoria, podtyp i pakiet (te parametry czyta Kreator). */
export function adresWznowienia(
  frontend: string,
  row: { category?: string | null; subtype?: string | null; plan_id?: string | null },
): string {
  if (!row.category) return `${frontend}/zgloszenie`;
  const q = new URLSearchParams({ topic: row.category });
  if (row.subtype) q.set("podtyp", row.subtype);
  if (row.plan_id) q.set("pakiet", row.plan_id);
  return `${frontend}/zgloszenie?${q.toString()}`;
}

export async function handleAbandonmentRegister(request: Request, env: Env): Promise<Response> {
  try {
    const body = (await request.json()) as RegisterRequest;
    const email = (body.email || "").trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,63}$/.test(email) || email.length > 254) {
      return jsonResponse({ ok: false, error: "Niepoprawny email" }, 400);
    }

    if (body.zgoda !== true) {
      return jsonResponse({ ok: false, error: "Brak zgody na przypomnienie" }, 400);
    }
    const kategoria = typeof body.categoryId === "string" && CATEGORY_LABELS[body.categoryId]
      ? body.categoryId
      : null;

    const now = Date.now();
    await env.DB.prepare(
      `INSERT INTO abandonment
        (email, case_id, category, subtype, plan_id, step, first_seen_at, last_seen_at, status, zgoda_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
        ON CONFLICT(email) DO UPDATE SET
          case_id = COALESCE(excluded.case_id, abandonment.case_id),
          category = COALESCE(excluded.category, abandonment.category),
          subtype = COALESCE(excluded.subtype, abandonment.subtype),
          plan_id = COALESCE(excluded.plan_id, abandonment.plan_id),
          step = excluded.step,
          last_seen_at = excluded.last_seen_at,
          zgoda_at = excluded.zgoda_at,
          status = CASE WHEN abandonment.status IN ('recovered', 'reminded') THEN abandonment.status ELSE 'pending' END`
    )
      .bind(
        email,
        null,
        kategoria,
        typeof body.subtypeId === "string" ? body.subtypeId.slice(0, 60) : null,
        typeof body.planId === "string" ? body.planId.slice(0, 40) : null,
        Number.isInteger(body.step) ? body.step : 0,
        now,
        now,
        now,
      )
      .run();

    return jsonResponse({ ok: true });
  } catch (err) {
    await bladDziennika(env, "porzucone_rejestracja", err);
    return jsonResponse({ ok: false, error: "Błąd zapisu" }, 500);
  }
}

/**
 * Mark abandonment as 'recovered' — wywoływane przez webhook po opłaceniu.
 * Idempotent.
 */
export async function markRecovered(env: Env, email: string): Promise<void> {
  if (!email) return;
  const lower = email.trim().toLowerCase();
  try {
    await env.DB.prepare(
      `UPDATE abandonment SET status = 'recovered', recovered_at = ? WHERE email = ?`
    )
      .bind(Date.now(), lower)
      .run();
  } catch (err) {
    await bladDziennika(env, "porzucone_odzyskanie", err);
  }
}

/**
 * Raz na dobę z zegara co 15 minut: jedno przypomnienie po 23 h, potem retencja 30 dni.
 */
export async function runAbandonmentFollowup(env: Env): Promise<{ reminded: number; errors: number }> {
  const now = Date.now();
  const cutoff = now - 23 * 60 * 60 * 1000; // 23h
  const maxAge = now - 14 * 24 * 60 * 60 * 1000; // 14 dni — po tym mark as expired

  const candidates = await env.DB.prepare(
    `SELECT email, case_id, category, subtype, plan_id, first_seen_at
       FROM abandonment
       WHERE status = 'pending'
         AND zgoda_at IS NOT NULL
         AND first_seen_at <= ?
         AND first_seen_at > ?
         AND (reminded_at IS NULL OR reminded_at < first_seen_at)
       LIMIT 200`
  )
    .bind(cutoff, maxAge)
    .all<{
      email: string;
      case_id: string | null;
      category: string | null;
      subtype: string | null;
      plan_id: string | null;
      first_seen_at: number;
    }>();

  let reminded = 0;
  let errors = 0;

  const frontend = env.FRONTEND_URL || "https://e-kancelaria.app";

  for (const row of candidates.results ?? []) {
    try {
      const resumeUrl = adresWznowienia(frontend, row);
      const caseLabel = row.category ? CATEGORY_LABELS[row.category] : undefined;
      const wypiszUrl = await adresWypisu(env, row.email);
      const tpl = templateAbandonmentRecovery(row.email, resumeUrl, caseLabel, wypiszUrl);

      const result = await wyslijPoczte(env, "porzucenie-przypomnienie", {
        to: row.email,
        subject: tpl.subject,
        html: tpl.html,
        headers: {
          "List-Unsubscribe": `<${wypiszUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      });

      if (!result.ok) {
        await zapiszZdarzenie(env, "blad.porzucone_przypomnienie", { opis: result.error }, "error");
        errors++;
        continue;
      }

      await env.DB.prepare(
        `UPDATE abandonment SET status = 'reminded', reminded_at = ? WHERE email = ?`
      )
        .bind(now, row.email)
        .run();

      reminded++;
    } catch (err) {
      await bladDziennika(env, "porzucone_przypomnienie", err);
      errors++;
    }
  }

  await env.DB.prepare("DELETE FROM abandonment WHERE first_seen_at <= ?")
    .bind(now - RETENCJA_MS)
    .run();

  return { reminded, errors };
}

async function podpisWypisu(env: Env, email: string): Promise<string> {
  return (await sha256Hex(`abandonment-wypisz|${env.JWT_SECRET}|${email}`)).slice(0, 32);
}

async function adresWypisu(env: Env, email: string): Promise<string> {
  const baza = "https://api.e-kancelaria.app";
  return `${baza}/abandonment/wypisz?e=${encodeURIComponent(email)}&p=${await podpisWypisu(env, email)}`;
}

/**
 * GET/POST /abandonment/wypisz?e=&p= — usunięcie adresu z przypomnień (odsyłacz z maila,
 * List-Unsubscribe-Post). Podpis wiąże odsyłacz z adresem, więc nie da się wypisać cudzego.
 */
export async function handleAbandonmentWypisz(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const email = (url.searchParams.get("e") || "").trim().toLowerCase();
  const podpis = url.searchParams.get("p") || "";
  const poprawny = !!email && podpis.length === 32 && await rowneStalyCzas(podpis, await podpisWypisu(env, email));
  if (poprawny) {
    await env.DB.prepare("DELETE FROM abandonment WHERE email = ?").bind(email).run();
  }
  const tresc = poprawny
    ? "Adres usunięty z przypomnień e-kancelaria.app. Nie wyślemy kolejnych wiadomości o tym zgłoszeniu."
    : "Odsyłacz jest nieprawidłowy. Napisz na support@e-kancelaria.app, a usuniemy adres ręcznie.";
  return new Response(
    `<!doctype html><html lang="pl"><meta charset="utf-8"><title>e-kancelaria.app</title><body style="font-family:sans-serif;max-width:560px;margin:48px auto;padding:0 16px"><p>${tresc}</p><p><a href="https://e-kancelaria.app">e-kancelaria.app</a></p></body></html>`,
    { status: poprawny ? 200 : 400, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
