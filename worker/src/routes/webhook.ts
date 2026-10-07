import { Env } from "../index";
import { analyzeCase } from "./analyze";
import { createMagicToken } from "../lib/auth";
import { wyslijPoczte } from "../lib/resend";
import {
  templateSignupVerify,
  templateLoginLink,
  templateNewsletterWelcome,
} from "../lib/email-templates";
import { markRecovered } from "./abandonment";
import { dodatkiZMetadanych, dozwoloneDodatki } from "../lib/oferta";
import { przyjmijKonsultacje, PAKIET_KONSULTACJI } from "./zamowienia";

const FRONTEND = "https://e-kancelaria.app";
const SIGNUP_TTL_MS = 24 * 60 * 60 * 1000; // 24h

const MAX_TIMESTAMP_DRIFT_S = 300; // 5 minut — tolerancja na zegar

/**
 * Weryfikacja HMAC podpisu między Next.js a tym Workerem.
 * Next.js wysyła: X-Worker-Timestamp + X-Worker-Signature = HMAC-SHA256(secret, timestamp.body)
 * Chroni przed: replay attacks (timestamp), tampering (HMAC), brute-force (timing-safe compare).
 */
async function verifyWorkerSignature(request: Request, body: string, env: Env): Promise<boolean> {
  const secret = env.WORKER_SECRET;
  if (!secret) {
    console.error("WORKER_SECRET is not configured — rejecting request");
    return false;
  }

  const timestamp = request.headers.get("X-Worker-Timestamp");
  const signature = request.headers.get("X-Worker-Signature");
  if (!timestamp || !signature) return false;

  // Sprawdź drift czasu — odrzuć requesty starsze niż 5 minut
  const ts = parseInt(timestamp, 10);
  if (isNaN(ts)) return false;
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - ts) > MAX_TIMESTAMP_DRIFT_S) return false;

  // Oblicz oczekiwany HMAC
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${timestamp}.${body}`)
  );
  const expected = Array.from(new Uint8Array(mac)).map(b => b.toString(16).padStart(2, "0")).join("");

  // Porównanie stałoczasowe
  if (expected.length !== signature.length) return false;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i++) {
    mismatch |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return mismatch === 0;
}

export async function handleWebhook(request: Request, env: Env): Promise<Response> {
  // Pobierz body jako tekst do weryfikacji podpisu
  const rawBody = await request.text();

  // Weryfikacja HMAC podpisu
  if (!await verifyWorkerSignature(request, rawBody, env)) {
    return new Response("Nieautoryzowany dostęp", { status: 401 });
  }

  let body: {
    type: string;
    data: {
      object: {
        id: string;
        customer_email?: string;
        customer_details?: { email?: string };
        metadata?: {
          caseId?: string;
          planId?: string;
          addons?: string;
          newsletterOptIn?: string; // "true" / "false"
        };
      };
    };
  };

  try {
    body = JSON.parse(rawBody) as typeof body;
  } catch {
    return new Response("Nieprawidłowy JSON", { status: 400 });
  }

  // Obsługujemy tylko checkout.session.completed
  if (body.type !== "checkout.session.completed") {
    return new Response("ok");
  }

  const session = body.data.object;
  const caseId = session.metadata?.caseId;
  const planId = session.metadata?.planId || "basic";
  // Dodatki z opłaconej sesji (kwotę z dodatkami sprawdziła trasa Next), tylko dozwolone dla pakietu.
  const dodatki = dozwoloneDodatki(planId, dodatkiZMetadanych(session.metadata?.addons));
  const newsletterOptIn = session.metadata?.newsletterOptIn === "true";
  const email = (session.customer_email || session.customer_details?.email || "").trim().toLowerCase();

  if (!caseId) {
    return new Response("Brak caseId w metadata", { status: 400 });
  }

  // Stripe i trasa Next ponawiaja zdarzenie. Powtorka tej samej sesji nie moze
  // drugi raz liczyc analizy, licznika zakupow ani wysylac maili.
  const zapisana = await env.DB
    .prepare("SELECT stripe_session_id FROM cases WHERE id = ?")
    .bind(caseId)
    .first<{ stripe_session_id: string | null }>();
  if (zapisana?.stripe_session_id && zapisana.stripe_session_id === session.id) {
    return new Response("ok");
  }

  const now = Date.now();

  // ─── Upsert user po emailu ────────────────────────────────────────────
  let userId: string | null = null;
  let isNewUser = false;

  if (email) {
    // Abandonment recovery — oznacz wpis jako 'recovered' (idempotent, brak-not-error)
    void markRecovered(env, email);

    const existing = await env.DB
      .prepare("SELECT id FROM users WHERE email = ?")
      .bind(email)
      .first<{ id: string }>();

    if (existing) {
      userId = existing.id;
    } else {
      userId = crypto.randomUUID();
      isNewUser = true;
      await env.DB
        .prepare(
          `INSERT INTO users (id, email, email_verified_at, terms_accepted_at, newsletter_opt_in_at,
                              paid_cases_count, last_active_at, created_at)
           VALUES (?, ?, NULL, ?, ?, 0, ?, ?)`
        )
        .bind(
          userId,
          email,
          now, // terms_accepted_at (checkout flow wymaga akceptacji)
          newsletterOptIn ? now : null,
          now,
          now,
        )
        .run();
    }

    // Jeśli istniejący user ale zaznaczył newsletter — i nie ma active opt-in — zapisz
    if (!isNewUser && newsletterOptIn) {
      await env.DB
        .prepare(
          `UPDATE users SET newsletter_opt_in_at = COALESCE(newsletter_opt_in_at, ?),
                           newsletter_unsubscribed_at = NULL, last_active_at = ?
           WHERE id = ?`
        )
        .bind(now, now, userId)
        .run();
    } else {
      await env.DB
        .prepare("UPDATE users SET last_active_at = ? WHERE id = ?")
        .bind(now, userId)
        .run();
    }
  }

  // ─── Powiąż sprawę i zwiększ licznik ──────────────────────────────────
  await env.DB.prepare(
    "UPDATE cases SET stripe_session_id = ?, plan = ?, addons = ?, status = 'paid', user_id = COALESCE(user_id, ?), updated_at = ? WHERE id = ?"
  ).bind(session.id, planId, JSON.stringify(dodatki), userId, now, caseId).run();

  let newPaidCount = 0;
  if (userId) {
    await env.DB
      .prepare("UPDATE users SET paid_cases_count = paid_cases_count + 1 WHERE id = ?")
      .bind(userId)
      .run();
    const fresh = await env.DB
      .prepare("SELECT paid_cases_count FROM users WHERE id = ?")
      .bind(userId)
      .first<{ paid_cases_count: number }>();
    newPaidCount = fresh?.paid_cases_count ?? 0;
  }

  // ─── Uruchom analizę asynchronicznie ──────────────────────────────────
  env.ctx.waitUntil(analyzeCase(caseId, env));
  // Konsultacja ekspercka: analiza w zakresie Pakietu Sprawy rusza jak wyżej, a obok
  // zapis w D1, powiadomienie operatora i link do umówienia terminu dla klienta.
  if (planId === PAKIET_KONSULTACJI) {
    env.ctx.waitUntil(przyjmijKonsultacje(env, caseId).catch((e) => console.error("Konsultacja:", e)));
  }

  // ─── Wyślij emaile (nie blokuj analizy) ───────────────────────────────
  env.ctx.waitUntil((async () => {
    if (!email) return;

    // Signup / login link dla nowego usera
    if (isNewUser) {
      try {
        const { plaintext, hash } = await createMagicToken();
        await env.DB
          .prepare(
            "INSERT INTO magic_links (token_hash, email, user_id, purpose, metadata, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
          )
          .bind(
            hash,
            email,
            userId,
            "signup-verify",
            JSON.stringify({ terms_accepted: true, newsletter_opt_in: newsletterOptIn }),
            now + SIGNUP_TTL_MS,
            now,
          )
          .run();
        const verifyUrl = `${FRONTEND}/potwierdz-email?token=${plaintext}&purpose=signup-verify`;
        const tpl = templateSignupVerify(email, verifyUrl);
        await wyslijPoczte(env, "signup-verify", { to: email, subject: tpl.subject, html: tpl.html });
      } catch (err) {
        console.error("Signup email failed:", err);
      }
    } else if (userId) {
      // Istniejący user — wyślij info o nowej sprawie (login link jako zachęta do panelu)
      try {
        const { plaintext, hash } = await createMagicToken();
        await env.DB
          .prepare(
            "INSERT INTO magic_links (token_hash, email, user_id, purpose, metadata, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
          )
          .bind(hash, email, userId, "login", "{}", now + 30 * 60 * 1000, now)
          .run();
        const loginUrl = `${FRONTEND}/potwierdz-email?token=${plaintext}&purpose=login`;
        const tpl = templateLoginLink(email, loginUrl);
        await wyslijPoczte(env, "login", { to: email, subject: tpl.subject, html: tpl.html });
      } catch (err) {
        console.error("Login email failed:", err);
      }
    }

    // Welcome newslettera — tylko przy opt-in
    if (newsletterOptIn && userId) {
      const unsubUrl = `${FRONTEND}/wypisz?u=${userId}`;
      const tpl = templateNewsletterWelcome(email, unsubUrl);
      try {
        await wyslijPoczte(env, "newsletter-powitanie", {
          to: email,
          subject: tpl.subject,
          html: tpl.html,
          headers: { "List-Unsubscribe": `<${unsubUrl}>` },
        });
      } catch (err) {
        console.error("Newsletter welcome failed:", err);
      }
    }

  })());

  return new Response("ok");
}
