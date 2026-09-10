/**
 * User-facing endpointy — wymagają ważnego JWT cookie.
 *
 *   GET /users/me          → { id, email, email_verified_at, newsletter_opt_in, paid_cases_count }
 *   GET /users/me/cases    → lista spraw usera (dla panelu)
 *   POST /users/me/unsubscribe-newsletter → wypisanie z newslettera
 *   PATCH /users/me/profil → dane profilowe (do formularza i faktury)
 *   POST /users/me/newsletter → włączenie/wyłączenie newslettera
 *   GET /users/me/eksport → kopia danych użytkownika (RODO art. 15 i 20)
 *   POST /users/me/usun → usunięcie konta (RODO art. 17)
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
  // bump last_active_at — slad ostatniej aktywnosci konta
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
              paid_cases_count, last_active_at, created_at, rola,
              imie_nazwisko, telefon, firma, nip, adres, kod_pocztowy, miejscowosc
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
      rola: string;
      imie_nazwisko: string | null;
      telefon: string | null;
      firma: string | null;
      nip: string | null;
      adres: string | null;
      kod_pocztowy: string | null;
      miejscowosc: string | null;
    }>();

  if (!user) return jsonResponse({ error: "User not found" }, 404);

  return jsonResponse({
    id: user.id,
    email: user.email,
    // Rola rozstrzyga o dostepie do administracji. Wykaz adresow w zmiennej
    // srodowiskowej zostaje wylacznie jako rozruch, do czasu az kazde konto
    // administracyjne bedzie mialo wpis w bazie.
    rola: user.rola ?? "klient",
    emailVerified: !!user.email_verified_at,
    newsletter: {
      subscribed: !!(user.newsletter_opt_in_at && !user.newsletter_unsubscribed_at),
      subscribedAt: user.newsletter_opt_in_at,
      unsubscribedAt: user.newsletter_unsubscribed_at,
    },
    paidCasesCount: user.paid_cases_count,
    lastActiveAt: user.last_active_at,
    createdAt: user.created_at,
    profil: {
      imie_nazwisko: user.imie_nazwisko,
      telefon: user.telefon,
      firma: user.firma,
      nip: user.nip,
      adres: user.adres,
      kod_pocztowy: user.kod_pocztowy,
      miejscowosc: user.miejscowosc,
    },
  });
}

export async function handleUserCases(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);

  const { results } = await env.DB
    .prepare(
      `SELECT id, category, subtype, plan, status, created_at, updated_at,
              (stripe_session_id IS NOT NULL AND stripe_session_id != '') AS oplacona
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
      oplacona: number;
    }>();

  return jsonResponse({ cases: results.map((c) => ({ ...c, oplacona: !!c.oplacona })) });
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


// ─── PATCH /users/me/profil ────────────────────────────────────────────
// Dane profilowe: podpowiadane w formularzu zgłoszenia i używane do faktury.
// Świadomie osobno od tożsamości logowania — e-mail zmienia się tylko przez
// ponowne uwierzytelnienie, nie przez formularz profilu.
const POLA_PROFILU = [
  "imie_nazwisko", "telefon", "firma", "nip",
  "adres", "kod_pocztowy", "miejscowosc",
] as const;

const LIMITY: Record<string, number> = {
  imie_nazwisko: 120, telefon: 30, firma: 200, nip: 20,
  adres: 200, kod_pocztowy: 12, miejscowosc: 100,
};

export async function handleProfilZapis(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);

  let input: Record<string, unknown>;
  try {
    input = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  const kolumny: string[] = [];
  const wartosci: (string | null)[] = [];
  for (const pole of POLA_PROFILU) {
    if (!(pole in input)) continue;
    const surowa = input[pole];
    if (surowa !== null && typeof surowa !== "string") {
      return jsonResponse({ error: `Pole ${pole} musi być tekstem` }, 400);
    }
    // Znaki sterujące wycinamy: dane trafiają do komparycji pisma i faktury.
    const wartosc = surowa === null ? null
      : String(surowa).replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, LIMITY[pole]);
    kolumny.push(`${pole} = ?`);
    wartosci.push(wartosc || null);
  }

  if (!kolumny.length) return jsonResponse({ error: "Brak pól do zapisania" }, 400);

  const nip = typeof input.nip === "string" ? input.nip.replace(/[^0-9]/g, "") : "";
  if (nip && nip.length !== 10) {
    return jsonResponse({ error: "NIP musi mieć 10 cyfr" }, 400);
  }

  kolumny.push("profil_zaktualizowany_at = ?");
  wartosci.push(String(Date.now()));

  await env.DB
    .prepare(`UPDATE users SET ${kolumny.join(", ")} WHERE id = ?`)
    .bind(...wartosci, auth.sub)
    .run();

  return jsonResponse({ ok: true });
}

// ─── POST /users/me/newsletter ─────────────────────────────────────────
export async function handleNewsletter(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);

  let input: { wlaczony?: boolean };
  try {
    input = (await request.json()) as { wlaczony?: boolean };
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }
  const teraz = Date.now();
  if (input.wlaczony === true) {
    await env.DB
      .prepare("UPDATE users SET newsletter_opt_in_at = ?, newsletter_unsubscribed_at = NULL WHERE id = ?")
      .bind(teraz, auth.sub).run();
  } else {
    await env.DB
      .prepare("UPDATE users SET newsletter_unsubscribed_at = ? WHERE id = ?")
      .bind(teraz, auth.sub).run();
  }
  return jsonResponse({ ok: true, wlaczony: input.wlaczony === true });
}

// ─── GET /users/me/eksport ─────────────────────────────────────────────
// RODO art. 15 i 20: kopia danych w postaci nadającej się do odczytu maszynowego.
export async function handleEksport(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);

  const user = await env.DB
    .prepare("SELECT * FROM users WHERE id = ?")
    .bind(auth.sub).first<Record<string, unknown>>();
  if (!user) return jsonResponse({ error: "User not found" }, 404);

  const sprawy = await env.DB
    .prepare(`SELECT id, category, subtype, plan, status, answers, result, created_at, updated_at
              FROM cases WHERE user_id = ? ORDER BY created_at DESC`)
    .bind(auth.sub).all<Record<string, unknown>>();

  const dane = {
    wygenerowano: new Date().toISOString(),
    zrodlo: "e-kancelaria.app",
    konto: user,
    sprawy: sprawy.results ?? [],
  };
  return new Response(JSON.stringify(dane, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="e-kancelaria-moje-dane.json"`,
    },
  });
}

// ─── POST /users/me/usun ───────────────────────────────────────────────
// RODO art. 17. Sprawy nie znikają — dokumentacja rozliczeniowa i dowodowa
// ma własny okres przechowywania — ale tracą powiązanie z osobą, a konto
// zostaje zanonimizowane i wylogowane.
export async function handleUsunKonto(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);

  const teraz = Date.now();
  const pseudonim = `usuniete-${auth.sub.slice(0, 8)}@e-kancelaria.invalid`;

  await env.DB.batch([
    env.DB.prepare("UPDATE cases SET user_id = NULL WHERE user_id = ?").bind(auth.sub),
    env.DB.prepare("DELETE FROM magic_links WHERE email = (SELECT email FROM users WHERE id = ?)").bind(auth.sub),
    env.DB.prepare(
      `UPDATE users SET email = ?, imie_nazwisko = NULL, telefon = NULL, firma = NULL,
       nip = NULL, adres = NULL, kod_pocztowy = NULL, miejscowosc = NULL,
       newsletter_unsubscribed_at = ?, profil_zaktualizowany_at = ? WHERE id = ?`,
    ).bind(pseudonim, teraz, teraz, auth.sub),
  ]);

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": "lexai_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
    },
  });
}
