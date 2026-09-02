/**
 * User-facing endpointy — wymagają ważnego JWT cookie.
 *
 *   GET /users/me          → { id, email, email_verified_at, newsletter_opt_in, paid_cases_count }
 *   GET /users/me/loyalty  → { count, nextReward, progressToNext }
 *   GET /users/me/cases    → lista spraw usera (dla panelu)
 *   POST /users/me/unsubscribe-newsletter → wypisanie z newslettera
 */

import { Env } from "../index";
import { authenticate } from "../lib/auth";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function requireAuth(request: Request, env: Env) {
  const payload = await authenticate(request, env.JWT_SECRET);
  if (!payload) return null;
  // bump last_active_at — aktywność profilu wymagana dla loyalty
  await env.DB
    .prepare("UPDATE users SET last_active_at = ? WHERE id = ?")
    .bind(Date.now(), payload.sub)
    .run();
  return payload;
}

// ─── GET /users/me ─────────────────────────────────────────────────────
export async function handleMe(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);

  const user = await env.DB
    .prepare(
      `SELECT id, email, email_verified_at, newsletter_opt_in_at, newsletter_unsubscribed_at,
              paid_cases_count, last_active_at, created_at
       FROM users WHERE id = ?`,
    )
    .bind(auth.sub)
    .first<{
      id: string;
      email: string;
      email_verified_at: number | null;
      newsletter_opt_in_at: number | null;
      newsletter_unsubscribed_at: number | null;
      paid_cases_count: number;
      last_active_at: number | null;
      created_at: number;
    }>();

  if (!user) return jsonResponse({ error: "User not found" }, 404);

  return jsonResponse({
    id: user.id,
    email: user.email,
    emailVerified: !!user.email_verified_at,
    newsletter: {
      subscribed: !!(user.newsletter_opt_in_at && !user.newsletter_unsubscribed_at),
      subscribedAt: user.newsletter_opt_in_at,
      unsubscribedAt: user.newsletter_unsubscribed_at,
    },
    paidCasesCount: user.paid_cases_count,
    lastActiveAt: user.last_active_at,
    createdAt: user.created_at,
  });
}

// ─── GET /users/me/loyalty ────────────────────────────────────────────
export async function handleLoyalty(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);

  const user = await env.DB
    .prepare("SELECT paid_cases_count, last_active_at FROM users WHERE id = ?")
    .bind(auth.sub)
    .first<{ paid_cases_count: number; last_active_at: number | null }>();

  if (!user) return jsonResponse({ error: "User not found" }, 404);

  // Profil aktywny = last_active_at w ostatnich 12 mc (lub nigdy jeszcze aktywny = dzisiaj bumpnęliśmy)
  const ACTIVE_WINDOW_MS = 365 * 24 * 60 * 60 * 1000;
  const isActive = user.last_active_at && (Date.now() - user.last_active_at) < ACTIVE_WINDOW_MS;

  const count = user.paid_cases_count;
  const cycle = count % 10; // 0..9

  // Następna nagroda: 5. = -50%, 10. = 1 zł
  let nextReward: "50%" | "1zl" | null = null;
  let progressToNext = 0;
  let nextAtCaseNumber = 0;

  if (cycle < 4) {
    // do 5. analizy
    nextReward = "50%";
    progressToNext = cycle; // 0..3
    nextAtCaseNumber = count + (5 - (cycle + 1)) + 1; // count+1 to nowa sprawa
  } else if (cycle === 4) {
    // następna zrealizuje -50%
    nextReward = "50%";
    progressToNext = 4;
    nextAtCaseNumber = count + 1;
  } else if (cycle < 9) {
    // 5-9: już po zniżce -50%, dążymy do 1 zł
    nextReward = "1zl";
    progressToNext = cycle - 4; // 1..4 po odblokowaniu -50%
    nextAtCaseNumber = count + (10 - (cycle + 1)) + 1;
  } else {
    // cycle === 9 → następna jest 10. (za 1 zł)
    nextReward = "1zl";
    progressToNext = 4;
    nextAtCaseNumber = count + 1;
  }

  return jsonResponse({
    paidCasesCount: count,
    cyclePosition: cycle + 1, // 1..10 dla UI
    nextReward: isActive ? nextReward : null,
    nextAtCaseNumber: isActive ? nextAtCaseNumber : null,
    progressToNextPercent: isActive ? Math.round((progressToNext / 5) * 100) : 0,
    isActive,
    activeUntil: user.last_active_at ? user.last_active_at + ACTIVE_WINDOW_MS : null,
  });
}

// ─── GET /users/me/cases ──────────────────────────────────────────────
export async function handleUserCases(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);

  const { results } = await env.DB
    .prepare(
      `SELECT id, category, subtype, plan, status, created_at, updated_at
       FROM cases WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`,
    )
    .bind(auth.sub)
    .all<{
      id: string;
      category: string;
      subtype: string | null;
      plan: string;
      status: string;
      created_at: number;
      updated_at: number;
    }>();

  return jsonResponse({ cases: results });
}

// ─── POST /users/me/unsubscribe-newsletter ────────────────────────────
export async function handleUnsubscribeNewsletter(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);

  await env.DB
    .prepare("UPDATE users SET newsletter_unsubscribed_at = ? WHERE id = ?")
    .bind(Date.now(), auth.sub)
    .run();

  return jsonResponse({ ok: true });
}

// ─── POST /newsletter/unsubscribe — publiczny (z linku w mailu, idempotent)
export async function handlePublicUnsubscribe(request: Request, env: Env): Promise<Response> {
  let input: { userId?: string };
  try {
    input = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  const userId = (input.userId || "").trim();
  // UUID v4 format sanity check
  if (!userId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    return jsonResponse({ error: "Nieprawidłowy identyfikator" }, 400);
  }

  const user = await env.DB
    .prepare("SELECT id FROM users WHERE id = ?")
    .bind(userId)
    .first<{ id: string }>();

  // Idempotent — nie ujawniamy czy user istnieje (enumeracja)
  if (user) {
    await env.DB
      .prepare("UPDATE users SET newsletter_unsubscribed_at = ? WHERE id = ?")
      .bind(Date.now(), userId)
      .run();
  }

  return jsonResponse({ ok: true });
}
