/**
 * Auth routes — magic link signup/login + verify + logout.
 *
 * Flow:
 *  POST /auth/request-link  { email, purpose: 'signup-verify' | 'login' | 'demo-verify', ...metadata }
 *    → tworzy magic_link (single-use, ważny 15m/30m/24h w zależności od purpose),
 *      wysyła Resend email z linkiem do /auth/verify?token=<plaintext>.
 *
 *  GET /auth/verify?token=<plaintext>[&purpose=<>]
 *    → weryfikuje token, upsertuje user (jeśli signup / demo-verify), ustawia JWT cookie,
 *      redirect na /panel (signup/login) lub na /wynik/<case_id> (demo-verify).
 *
 *  POST /auth/logout
 *    → czyści cookie.
 */

import { Env } from "../index";
import {
  createMagicToken,
  sha256Hex,
  signJwt,
  sessionCookie,
  clearSessionCookie,
  authenticate,
} from "../lib/auth";
import { wyslijPoczte } from "../lib/resend";
import {
  templateDemoVerify,
  templateLoginLink,
  templateSignupVerify,
  templateNewsletterWelcome, templateZmianaEmail } from "../lib/email-templates";

type Purpose = "signup-verify" | "login" | "demo-verify" | "email-change";

const TTL: Record<Purpose, number> = {
  "demo-verify": 15 * 60 * 1000,      // 15 min
  "login": 30 * 60 * 1000,            // 30 min
  "signup-verify": 24 * 60 * 60 * 1000, // 24h
  "email-change": 30 * 60 * 1000,     // 30 min
};

const FRONTEND = "https://e-kancelaria.app";
// Najwyżej 5 odsyłaczy na jeden adres w ciągu godziny (niezależnie od adresu IP).
const LINKI_NA_ADRES_LIMIT = 5;
const LINKI_NA_ADRES_OKNO_MS = 60 * 60 * 1000;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function isValidEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 254;
}

// ─── POST /auth/request-link ───────────────────────────────────────────
export async function handleRequestLink(request: Request, env: Env): Promise<Response> {
  let input: {
    email?: string;
    purpose?: Purpose;
    terms_accepted?: boolean;
    newsletter_opt_in?: boolean;
    case_id?: string;
    powrot?: string;
  };
  try {
    input = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  const email = (input.email || "").trim().toLowerCase();
  const purpose = input.purpose;

  if (!email || !isValidEmail(email)) {
    return jsonResponse({ error: "Nieprawidłowy adres email" }, 400);
  }
  if (!purpose || !["signup-verify", "login", "demo-verify"].includes(purpose)) {
    // "email-change" ma wlasna trase (/users/me/zmien-email) — wymaga sesji.
    return jsonResponse({ error: "Nieprawidłowy purpose" }, 400);
  }

  // Dla demo + signup — RODO: regulamin musi być zaakceptowany
  if ((purpose === "demo-verify" || purpose === "signup-verify") && !input.terms_accepted) {
    return jsonResponse({ error: "Akceptacja regulaminu wymagana" }, 400);
  }

  // Dla demo — newsletter obowiązkowy (warunek darmowego demo)
  if (purpose === "demo-verify" && !input.newsletter_opt_in) {
    return jsonResponse({ error: "Zapis na newsletter wymagany dla demo" }, 400);
  }

  // Tworzymy token + hashujemy — plaintext poleci mailem, hash do DB
  const { plaintext, hash } = await createMagicToken();
  const now = Date.now();
  const expiresAt = now + TTL[purpose];

  // Limit odsyłaczy na adres (BEZ-9): limit per IP nie chronił skrzynki przed wysyłką z wielu adresów IP.
  const wyslaneNaAdres = await env.DB
    .prepare("SELECT COUNT(*) AS liczba FROM magic_links WHERE email = ? AND created_at > ?")
    .bind(email, now - LINKI_NA_ADRES_OKNO_MS)
    .first<{ liczba: number }>();
  if ((wyslaneNaAdres?.liczba ?? 0) >= LINKI_NA_ADRES_LIMIT) {
    return jsonResponse({ error: "Zbyt wiele odsyłaczy na ten adres. Spróbuj ponownie za godzinę." }, 429);
  }

  // Istniejący user (jeśli jest)
  const existingUser = await env.DB
    .prepare("SELECT id FROM users WHERE email = ?")
    .bind(email)
    .first<{ id: string }>();

  // Sciezka powrotu przechodzi przez odsylacz, bo wiadomosc otwiera sie czesto
  // w innej przegladarce niz ta, w ktorej klient zaczynal. Przyjmujemy wylacznie
  // sciezke wewnetrzna zaczynajaca sie od jednego ukosnika — inaczej odsylacz
  // dalby sie uzyc do przekierowania na obca witryne.
  const powrot = typeof input.powrot === "string"
    && /^\/[A-Za-z0-9\-._~!$&'()*+,;=:@%/?]*$/.test(input.powrot)
    && !input.powrot.startsWith("//")
    ? input.powrot.slice(0, 200)
    : null;

  const metadata = JSON.stringify({
    terms_accepted: !!input.terms_accepted,
    newsletter_opt_in: !!input.newsletter_opt_in,
    case_id: input.case_id || null,
    powrot,
  });

  await env.DB
    .prepare(
      "INSERT INTO magic_links (token_hash, email, user_id, purpose, metadata, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(hash, email, existingUser?.id || null, purpose, metadata, expiresAt, now)
    .run();

  // Budujemy link — callback do Next.js który potem wywoła worker /auth/verify
  const verifyUrl = `${FRONTEND}/potwierdz-email?token=${plaintext}&purpose=${purpose}`;

  // Template i wysyłka
  const tpl =
    purpose === "demo-verify" ? templateDemoVerify(email, verifyUrl)
    : purpose === "signup-verify" ? templateSignupVerify(email, verifyUrl)
    : templateLoginLink(email, verifyUrl);

  const sendResult = await wyslijPoczte(env, purpose, {
    to: email,
    subject: tpl.subject,
    html: tpl.html,
  });

  if (!sendResult.ok) {
    console.error("Resend failed:", sendResult.error);
    // Nie ujawniamy szczegółów błędu zewnętrznie, ale sygnalizujemy problem
    return jsonResponse({ error: "Nie udało się wysłać emaila. Spróbuj ponownie." }, 502);
  }

  return jsonResponse({ ok: true, message: "Link został wysłany na podany adres email." });
}

// ─── GET /auth/verify?token=... ────────────────────────────────────────
/**
 * Niepowodzenie potwierdzenia adresu ma trafic na strone e-kancelarii, a nie
 * zostawic klienta z surowym JSON-em na domenie api. Kod przyczyny idzie w
 * parametrze `blad`, strona /potwierdz-email tlumaczy go na komunikat po polsku.
 */
function powrotZBledem(kod: string): Response {
  return new Response(null, {
    status: 303,
    headers: { "Location": `${FRONTEND}/potwierdz-email?blad=${kod}` },
  });
}

export async function handleVerify(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const plaintext = url.searchParams.get("token");

  if (!plaintext) {
    return powrotZBledem("brak-tokenu");
  }

  const hash = await sha256Hex(plaintext);
  const row = await env.DB
    .prepare(
      "SELECT token_hash, email, user_id, purpose, metadata, expires_at, used_at FROM magic_links WHERE token_hash = ?",
    )
    .bind(hash)
    .first<{
      token_hash: string;
      email: string;
      user_id: string | null;
      purpose: Purpose;
      metadata: string;
      expires_at: number;
      used_at: number | null;
    }>();

  if (!row) return powrotZBledem("nieprawidlowy");
  if (row.used_at) return powrotZBledem("uzyty");
  if (row.expires_at < Date.now()) return powrotZBledem("wygasl");

  const meta = JSON.parse(row.metadata || "{}") as {
    terms_accepted?: boolean;
    newsletter_opt_in?: boolean;
    case_id?: string | null;
    powrot?: string | null;
  };

  const now = Date.now();
  // Przejęcie linku jednym warunkowym UPDATE przed skutkami ubocznymi (BEZ-4):
  // z dwóch równoległych użyć tylko jedno dostaje changes = 1 i sesję.
  const przejecie = await env.DB
    .prepare("UPDATE magic_links SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at >= ?")
    .bind(now, hash, now)
    .run();
  if ((przejecie.meta?.changes ?? 0) !== 1) return powrotZBledem("uzyty");

  let userId = row.user_id;

  // Signup / demo-verify — utwórz user jeśli nie istnieje, lub oznacz verified
  if (!userId && (row.purpose === "signup-verify" || row.purpose === "demo-verify")) {
    userId = crypto.randomUUID();
    await env.DB
      .prepare(
        `INSERT INTO users (
          id, email, email_verified_at, terms_accepted_at, newsletter_opt_in_at,
          paid_cases_count, last_active_at, created_at
        ) VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      )
      .bind(
        userId,
        row.email,
        now,
        meta.terms_accepted ? now : now,
        meta.newsletter_opt_in ? now : null,
        now,
        now,
      )
      .run();

    // Jeśli newsletter opt-in — wyślij welcome newslettera
    if (meta.newsletter_opt_in) {
      const unsubUrl = `${FRONTEND}/wypisz?u=${userId}`;
      const nlTpl = templateNewsletterWelcome(row.email, unsubUrl);
      await wyslijPoczte(env, "newsletter-powitanie", {
        to: row.email,
        subject: nlTpl.subject,
        html: nlTpl.html,
        headers: { "List-Unsubscribe": `<${unsubUrl}>` },
      });
    }
  } else if (userId && row.purpose === "email-change") {
    // Odsylacz poszedl na NOWY adres (row.email), wiec klikniecie dowodzi, ze
    // klient nim wlada. Stary adres zostaje w sprawach jako kontakt z chwili zlecenia.
    const zajety = await env.DB
      .prepare("SELECT id FROM users WHERE email = ? AND id != ?")
      .bind(row.email, userId)
      .first<{ id: string }>();
    if (zajety) return powrotZBledem("adres-zajety");
    await env.DB
      .prepare("UPDATE users SET email = ?, email_verified_at = ?, last_active_at = ? WHERE id = ?")
      .bind(row.email, now, now, userId)
      .run();
  } else if (userId) {
    // Login — oznacz verified jeśli jeszcze nie, bump last_active
    await env.DB
      .prepare("UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?), last_active_at = ? WHERE id = ?")
      .bind(now, now, userId)
      .run();
  }

  // Generujemy JWT
  if (!userId) return powrotZBledem("blad-sesji");
  const jwt = await signJwt({ sub: userId, email: row.email }, env.JWT_SECRET);

  // Redirect w zależności od purpose
  // Powrot tam, skad klient przyszedl — sprawdzony ponownie, bo metadane
  // przeszly przez baze i nie sa juz tym samym, co przyszlo w zadaniu.
  const zadanyPowrot = typeof meta.powrot === "string"
    && /^\/[A-Za-z0-9\-._~!$&'()*+,;=:@%/?]*$/.test(meta.powrot)
    && !meta.powrot.startsWith("//")
    ? meta.powrot
    : null;

  const redirect =
    row.purpose === "demo-verify" && meta.case_id
      ? `${FRONTEND}/wynik/${meta.case_id}`
      : zadanyPowrot
        ? `${FRONTEND}${zadanyPowrot}`
        : `${FRONTEND}/panel`;

  return new Response(null, {
    status: 303,
    headers: {
      "Location": redirect,
      "Set-Cookie": sessionCookie(jwt),
    },
  });
}

// ─── POST /auth/logout ─────────────────────────────────────────────────
export async function handleLogout(_request: Request, _env: Env): Promise<Response> {
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": clearSessionCookie(),
    },
  });
}


// ─── GET /auth/stan ────────────────────────────────────────────────────
// Lekkie pytanie „czy jestem zalogowany" dla paska nawigacji. Zawsze 200,
// zeby brak sesji u gościa nie zapalal bledu w konsoli przegladarki przy
// kazdym otwarciu strony. Nie zwraca zadnych danych konta.
export async function handleStanSesji(request: Request, env: Env): Promise<Response> {
  const payload = await authenticate(request, env.JWT_SECRET);
  return new Response(JSON.stringify({ zalogowany: !!payload }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

// ─── POST /users/me/zmien-email ───────────────────────────────────────
// Adres jest tozsamoscia konta, wiec zmiana wymaga sesji ORAZ potwierdzenia
// odsylaczem wyslanym na nowy adres. Do 04.09.2026 zmiana byla niemozliwa.
export async function handleZmienEmail(request: Request, env: Env): Promise<Response> {
  const auth = await authenticate(request, env.JWT_SECRET);
  if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);

  let input: { email?: string };
  try {
    input = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }
  const nowy = (input.email || "").trim().toLowerCase();
  if (!nowy || !isValidEmail(nowy)) {
    return jsonResponse({ error: "Nieprawidłowy adres e-mail" }, 400);
  }
  if (nowy === auth.email) {
    return jsonResponse({ error: "To jest obecny adres konta" }, 400);
  }
  const zajety = await env.DB
    .prepare("SELECT id FROM users WHERE email = ?")
    .bind(nowy)
    .first<{ id: string }>();
  if (zajety) {
    // Ten sam komunikat, co przy powodzeniu — inaczej trasa zdradzalaby, kto ma konto.
    return jsonResponse({ ok: true, message: "Jeśli adres jest dostępny, wysłaliśmy na niego odsyłacz potwierdzający." });
  }

  const { plaintext, hash } = await createMagicToken();
  const now = Date.now();
  await env.DB
    .prepare(
      "INSERT INTO magic_links (token_hash, email, user_id, purpose, metadata, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    )
    .bind(hash, nowy, auth.sub, "email-change", JSON.stringify({ poprzedni: auth.email }), now + TTL["email-change"], now)
    .run();

  const verifyUrl = `${FRONTEND}/potwierdz-email?token=${plaintext}&purpose=email-change`;
  const tpl = templateZmianaEmail(nowy, verifyUrl);
  const wynik = await wyslijPoczte(env, "email-change", { to: nowy, subject: tpl.subject, html: tpl.html });
  if (!wynik.ok) {
    return jsonResponse({ error: "Nie udało się wysłać wiadomości. Spróbuj ponownie." }, 502);
  }
  return jsonResponse({ ok: true, message: "Jeśli adres jest dostępny, wysłaliśmy na niego odsyłacz potwierdzający." });
}
