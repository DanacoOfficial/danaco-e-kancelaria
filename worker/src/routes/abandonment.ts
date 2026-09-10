/**
 * Abandonment recovery — rejestracja niedokończonych zgłoszeń i follow-up.
 *
 * Audyt 2026-05-30: brak recovery zmniejszał konwersję 15-25%.
 * Typowy scenariusz: klient zaczyna wypełniać formularz, telefonuje teściowa,
 * zamyka kartę → nigdy nie wraca. Z follow-up wraca ~20% z nich.
 *
 * Flow:
 *  1. Next.js po 60s bezczynności na kroku 0/1 wysyła POST /abandonment/register
 *     z email + step + categoryId.
 *  2. Worker zapisuje (UPSERT) — jeden rekord na email.
 *  3. Cron (codziennie 09:00 UTC) szuka rekordów z first_seen_at >= 23h temu,
 *     status='pending' → wysyła email.
 *  4. Po recovery (klient ukończył checkout) wpis oznaczany jako 'recovered'.
 */

import { templateAbandonmentRecovery } from "../lib/email-templates";
import { wyslijPoczte } from "../lib/resend";
import type { Env } from "../index";

interface RegisterRequest {
  email: string;
  categoryId?: string | null;
  subtypeId?: string | null;
  planId?: string | null;
  step?: number;
  caseId?: string | null;
  firstSeenAt?: number;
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
 * POST /abandonment/register — UPSERT rekordu abandonment.
 * Wywoływane z front-endu best-effort, brak autentykacji (email = id).
 * Rate limiting na poziomie index.ts.
 */
export async function handleAbandonmentRegister(request: Request, env: Env): Promise<Response> {
  try {
    const body = (await request.json()) as RegisterRequest;
    const email = (body.email || "").trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,63}$/.test(email) || email.length > 254) {
      return jsonResponse({ ok: false, error: "Niepoprawny email" }, 400);
    }

    const now = Date.now();
    const firstSeen = body.firstSeenAt && body.firstSeenAt > 0 ? body.firstSeenAt : now;

    await env.DB.prepare(
      `INSERT INTO abandonment
        (email, case_id, category, subtype, plan_id, step, first_seen_at, last_seen_at, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
        ON CONFLICT(email) DO UPDATE SET
          case_id = COALESCE(excluded.case_id, abandonment.case_id),
          category = COALESCE(excluded.category, abandonment.category),
          subtype = COALESCE(excluded.subtype, abandonment.subtype),
          plan_id = COALESCE(excluded.plan_id, abandonment.plan_id),
          step = excluded.step,
          last_seen_at = excluded.last_seen_at,
          status = CASE WHEN abandonment.status = 'recovered' THEN 'recovered' ELSE 'pending' END`
    )
      .bind(
        email,
        body.caseId ?? null,
        body.categoryId ?? null,
        body.subtypeId ?? null,
        body.planId ?? null,
        body.step ?? 0,
        firstSeen,
        now,
      )
      .run();

    return jsonResponse({ ok: true });
  } catch (err) {
    console.error("abandonment/register error:", err);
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
    console.error("markRecovered error:", err);
  }
}

/**
 * Cron — wywoływane raz dziennie z cron-update.ts.
 * Szuka rekordów porzuconych >23h temu i wysyła follow-up.
 */
export async function runAbandonmentFollowup(env: Env): Promise<{ reminded: number; errors: number }> {
  const now = Date.now();
  const cutoff = now - 23 * 60 * 60 * 1000; // 23h
  const maxAge = now - 14 * 24 * 60 * 60 * 1000; // 14 dni — po tym mark as expired

  const candidates = await env.DB.prepare(
    `SELECT email, case_id, category, subtype, plan_id, first_seen_at
       FROM abandonment
       WHERE status = 'pending'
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
      const resumeUrl = row.case_id
        ? `${frontend}/zgloszenie?resume=${encodeURIComponent(row.case_id)}`
        : `${frontend}/zgloszenie`;

      const caseLabel = row.category ? CATEGORY_LABELS[row.category] : undefined;

      const tpl = templateAbandonmentRecovery(row.email, resumeUrl, caseLabel);

      const result = await wyslijPoczte(env, "porzucenie-przypomnienie", {
        to: row.email,
        subject: tpl.subject,
        html: tpl.html,
      });

      if (!result.ok) {
        console.error("Resend failed for", row.email, result.error);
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
      console.error("abandonment followup error for", row.email, err);
      errors++;
    }
  }

  // Mark old records as expired
  await env.DB.prepare(
    `UPDATE abandonment SET status = 'expired'
       WHERE status = 'pending' AND first_seen_at <= ?`
  )
    .bind(maxAge)
    .run();

  return { reminded, errors };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
