// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Auth routes — magic link signup/login + verify + logout.
 *
 * Flow:
 *  POST /auth/request-link  { email, purpose: 'signup-verify' | 'login', ...metadata }
 *    → tworzy magic_link (single-use, ważny 15m/30m/24h w zależności od purpose),
 *      wysyła Resend email z linkiem do /auth/verify?token=<plaintext>.
 *
 *  GET /auth/verify?token=<plaintext>[&purpose=<>]
 *    → ekran potwierdzenia (bez zużycia tokenu); POST /auth/verify z formularza
 *      zużywa token, zakłada konto (signup-verify), ustawia JWT cookie,
 *      redirect na ścieżkę powrotu (trasy strefy klienta na login.e-kancelaria.app) albo panel.
 *
 *  POST /auth/logout
 *    → czyści cookie i unieważnia sesje konta (503, gdy zapis unieważnienia się nie udał).
 */

import { Env } from "../index";
import {
  createMagicToken,
  sha256Hex,
  signJwt,
  sessionCookie,
  clearSessionCookie,
  authenticate,
  uniewaznijSesje,
} from "../lib/auth";
import { wyslijPoczte } from "../lib/resend";
import { zapiszZdarzenie } from "../lib/dziennik";
import { DOMENA_USUNIETYCH, kontoAktywne } from "../lib/konto";
import { ADRES_STREFY_KLIENTA, adresPowrotu } from "../lib/pochodzenie";
import {
  templateLoginLink,
  templateSignupVerify,
  templateNewsletterWelcome, templateZmianaEmail } from "../lib/email-templates";

type Purpose = "signup-verify" | "login" | "email-change";

const TTL: Record<Purpose, number> = {
  "login": 30 * 60 * 1000,            // 30 min
  "signup-verify": 24 * 60 * 60 * 1000, // 24h
  "email-change": 30 * 60 * 1000,     // 30 min
};

const FRONTEND = "https://e-kancelaria.app";
const LIMIT_ODSYLACZY_NA_GODZINE = 10;
const KOMUNIKAT_WYSLANO = "Jeśli adres jest powiązany z kontem, wysłaliśmy na niego odsyłacz.";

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
    return jsonResponse({ error: "Nieprawidłowy format danych (JSON)" }, 400);
  }

  const email = (input.email || "").trim().toLowerCase();
  const purpose = input.purpose;

  if (!email || !isValidEmail(email)) {
    return jsonResponse({ error: "Nieprawidłowy adres email" }, 400);
  }
  // "email-change" ma własną trasę (wymaga sesji); "demo-verify" wycofane razem z pakietem Demo.
  if (!purpose || !["signup-verify", "login"].includes(purpose)) {
    return jsonResponse({ error: "Nieprawidłowy purpose" }, 400);
  }

  if (purpose === "signup-verify" && !input.terms_accepted) {
    return jsonResponse({ error: "Akceptacja regulaminu wymagana" }, 400);
  }

  const now = Date.now();

  // Limit na adres: najwyżej 10 odsyłaczy na godzinę, niezależnie od adresu IP (ochrona skrzynki przed zalewem;
  // 3 blokowały klienta, któremu skaner poczty albo spam zjadł pierwsze wiadomości — rozpoznanie L-9, 13.10.2026).
  const ostatnie = await env.DB
    .prepare("SELECT COUNT(*) AS n FROM magic_links WHERE email = ? AND created_at > ?")
    .bind(email, now - 60 * 60 * 1000)
    .first<{ n: number }>();
  if ((ostatnie?.n ?? 0) >= LIMIT_ODSYLACZY_NA_GODZINE) {
    return jsonResponse({ error: "Wysłaliśmy już kilka odsyłaczy na ten adres. Spróbuj ponownie za godzinę." }, 429);
  }

  const existingUser = await env.DB
    .prepare("SELECT id FROM users WHERE email = ? AND email NOT LIKE ?")
    .bind(email, `%${DOMENA_USUNIETYCH}`)
    .first<{ id: string }>();

  // Logowanie bez konta nie wysyła odsyłacza, a odpowiedź jest taka sama jak przy
  // wysyłce — trasa nie zdradza, kto ma konto.
  if (purpose === "login" && !existingUser) {
    return jsonResponse({ ok: true, message: KOMUNIKAT_WYSLANO });
  }

  const { plaintext, hash } = await createMagicToken();
  const expiresAt = now + TTL[purpose];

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
  const verifyUrl = `${ADRES_STREFY_KLIENTA}/potwierdz-email?token=${plaintext}&purpose=${purpose}`;

  const tpl = purpose === "signup-verify"
    ? templateSignupVerify(email, verifyUrl)
    : templateLoginLink(email, verifyUrl);

  const sendResult = await wyslijPoczte(env, purpose, {
    to: email,
    subject: tpl.subject,
    html: tpl.html,
  });

  if (!sendResult.ok) {
    await zapiszZdarzenie(env, "blad.mail_logowania", { kod: purpose, opis: sendResult.error }, "error");
    // Nie ujawniamy szczegółów błędu zewnętrznie, ale sygnalizujemy problem
    return jsonResponse({ error: "Nie udało się wysłać emaila. Spróbuj ponownie." }, 502);
  }

  return jsonResponse({ ok: true, message: KOMUNIKAT_WYSLANO });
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
    headers: { "Location": `${ADRES_STREFY_KLIENTA}/potwierdz-email?blad=${kod}` },
  });
}

/** Adres zamaskowany do ekranu potwierdzenia: pierwsza litera i domena (j***@example.com). */
export function maskujAdres(email: string): string {
  const [lokalna, domena] = email.split("@");
  return `${(lokalna || "").slice(0, 1)}***@${domena || ""}`;
}

function esc(tekst: string): string {
  return tekst.replace(/[&<>"']/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[z] as string));
}

/**
 * GET /auth/verify?token=… — ekran świadomego potwierdzenia (SEC-03). Samo otwarcie odsyłacza nie loguje
 * i nie zużywa tokenu: cudzy odsyłacz podsunięty w linku nie przełącza po cichu konta przeglądarki.
 * Zalogowanie wykonuje dopiero formularz POST z tej strony (to samo pochodzenie co Worker).
 */
export async function handleVerify(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const plaintext = url.searchParams.get("token");
  if (!plaintext) return powrotZBledem("brak-tokenu");

  const stan = await env.DB
    .prepare("SELECT email, purpose, used_at, expires_at FROM magic_links WHERE token_hash = ?")
    .bind(await sha256Hex(plaintext))
    .first<{ email: string; purpose: Purpose; used_at: number | null; expires_at: number }>();
  if (!stan) return powrotZBledem("nieprawidlowy");
  if (stan.used_at) return powrotZBledem("uzyty");
  if (stan.expires_at < Date.now()) return powrotZBledem("wygasl");

  const sesja = await authenticate(request, env.JWT_SECRET, env.DB);
  const inneKonto = !!sesja && sesja.email !== stan.email;
  const akcja = stan.purpose === "email-change" ? "Potwierdź nowy adres konta"
    : stan.purpose === "signup-verify" ? "Potwierdź adres i zaloguj się" : "Zaloguj się";
  const html = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(akcja)} — e-kancelaria.app</title></head>
<body style="font-family:system-ui,sans-serif;max-width:32rem;margin:4rem auto;padding:0 1.5rem;color:#1f2933">
<h1 style="font-size:1.4rem">${esc(akcja)}</h1>
<p>Konto: <strong>${esc(maskujAdres(stan.email))}</strong></p>
${inneKonto ? `<p style="color:#9a3412">Ta przeglądarka jest zalogowana na inne konto (${esc(maskujAdres(sesja!.email))}). Potwierdzenie przełączy ją na konto powyżej.</p>` : ""}
<p>Jeśli nie prosiłeś o ten odsyłacz, zamknij tę stronę — nic się nie zmieni.</p>
<form method="post" action="/auth/verify">
<input type="hidden" name="token" value="${esc(plaintext)}">
<button type="submit" style="padding:.7rem 1.4rem;font-size:1rem;border:0;border-radius:.5rem;background:#1d4ed8;color:#fff;cursor:pointer">${esc(akcja)}</button>
</form></body></html>`;
  return new Response(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}

/** POST /auth/verify (formularz z ekranu potwierdzenia albo JSON {token}) — zużywa odsyłacz i ustawia sesję. */
export async function handleVerifyPost(request: Request, env: Env): Promise<Response> {
  let plaintext = "";
  const typ = request.headers.get("Content-Type") || "";
  try {
    if (typ.includes("application/json")) {
      plaintext = String(((await request.json()) as { token?: unknown }).token ?? "");
    } else {
      plaintext = String((await request.formData()).get("token") ?? "");
    }
  } catch {
    return powrotZBledem("brak-tokenu");
  }
  if (!plaintext) return powrotZBledem("brak-tokenu");

  const hash = await sha256Hex(plaintext);
  const now = Date.now();
  // Zużycie odsyłacza jednym zapytaniem: dwa równoległe kliknięcia nie dadzą dwóch sesji.
  const zuzyty = await env.DB
    .prepare(
      `UPDATE magic_links SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at >= ?
       RETURNING token_hash, email, user_id, purpose, metadata, expires_at, used_at`,
    )
    .bind(now, hash, now)
    .first<{
      token_hash: string;
      email: string;
      user_id: string | null;
      purpose: Purpose;
      metadata: string;
      expires_at: number;
      used_at: number | null;
    }>();

  const row = zuzyty;
  if (!row) {
    const stan = await env.DB
      .prepare("SELECT used_at, expires_at FROM magic_links WHERE token_hash = ?")
      .bind(hash)
      .first<{ used_at: number | null; expires_at: number }>();
    if (!stan) return powrotZBledem("nieprawidlowy");
    return powrotZBledem(stan.used_at ? "uzyty" : "wygasl");
  }

  let surowe: unknown = {};
  try { surowe = JSON.parse(row.metadata || "{}"); } catch { surowe = {}; }
  const meta = (surowe && typeof surowe === "object" ? surowe : {}) as {
    terms_accepted?: boolean;
    newsletter_opt_in?: boolean;
    case_id?: string | null;
    powrot?: string | null;
  };

  let userId = row.user_id;

  // Rejestracja: konto mogło powstać między wysłaniem a kliknięciem odsyłacza
  // (zakup, drugi odsyłacz) — INSERT nie może wtedy kończyć się wyjątkiem UNIQUE.
  if (!userId && row.purpose === "signup-verify") {
    const nowe = await env.DB
      .prepare(
        `INSERT INTO users (
          id, email, email_verified_at, terms_accepted_at, newsletter_opt_in_at,
          paid_cases_count, last_active_at, created_at
        ) VALUES (?, ?, ?, ?, ?, 0, ?, ?)
        ON CONFLICT(email) DO NOTHING`,
      )
      .bind(crypto.randomUUID(), row.email, now, now, meta.newsletter_opt_in ? now : null, now, now)
      .run();
    const konto = await env.DB
      .prepare("SELECT id FROM users WHERE email = ?")
      .bind(row.email)
      .first<{ id: string }>();
    userId = konto?.id ?? null;
    if (userId && (nowe.meta?.changes ?? 0) === 0) {
      await env.DB
        .prepare("UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?), last_active_at = ? WHERE id = ?")
        .bind(now, now, userId)
        .run();
    }

    if (userId && (nowe.meta?.changes ?? 0) > 0 && meta.newsletter_opt_in) {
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
    // Zmiana adresu = zmiana tożsamości konta: sesje wystawione wcześniej (także skradzione) przestają działać.
    // Sesja wystawiona poniżej, w tej samej sekundzie, ma być ważna, stąd odjęcie sekundy.
    if (!(await uniewaznijSesje(env.DB, userId, Math.floor(now / 1000) - 1))) {
      await zapiszZdarzenie(env, "blad.zmiana_adresu", { kod: "sesje_od" }, "error");
    }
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

  const redirect = adresPowrotu(zadanyPowrot);

  return new Response(null, {
    status: 303,
    headers: {
      "Location": redirect,
      "Set-Cookie": sessionCookie(jwt),
    },
  });
}

// ─── POST /auth/logout ─────────────────────────────────────────────────
export async function handleLogout(request: Request, env: Env): Promise<Response> {
  // Wylogowanie unieważnia także skradzione kopie ciasteczka: wszystkie sesje konta wystawione do tej
  // chwili przestają działać (BEZ-9), na każdym urządzeniu. Nowe logowanie odsyłaczem działa jak zwykle.
  // Ciasteczko przeglądarki znika zawsze; skutek globalny potwierdzamy tylko po udanym zapisie (SEC-02).
  const sesja = await authenticate(request, env.JWT_SECRET);
  const uniewaznione = sesja ? await uniewaznijSesje(env.DB, sesja.sub, Math.floor(Date.now() / 1000)) : true;
  if (!uniewaznione) {
    await zapiszZdarzenie(env, "blad.wylogowanie", { kod: "sesje_od" }, "error");
  }
  return new Response(JSON.stringify(uniewaznione
    ? { ok: true }
    : { ok: false, error: "Wylogowano tę przeglądarkę, ale nie udało się unieważnić sesji na innych urządzeniach. Spróbuj ponownie." }), {
    status: uniewaznione ? 200 : 503,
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
  const payload = await authenticate(request, env.JWT_SECRET, env.DB);
  // Sesja usunietego konta (inne urzadzenie, JWT wazny do 7 dni) nie liczy sie jako zalogowanie.
  const zalogowany = !!payload && await kontoAktywne(env, payload.sub);
  return new Response(JSON.stringify({ zalogowany }), {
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
  const auth = await authenticate(request, env.JWT_SECRET, env.DB);
  if (!auth || !(await kontoAktywne(env, auth.sub))) return jsonResponse({ error: "Wymagane zalogowanie" }, 401);

  let input: { email?: string };
  try {
    input = await request.json();
  } catch {
    return jsonResponse({ error: "Nieprawidłowy format danych (JSON)" }, 400);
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

  const verifyUrl = `${ADRES_STREFY_KLIENTA}/potwierdz-email?token=${plaintext}&purpose=email-change`;
  const tpl = templateZmianaEmail(nowy, verifyUrl);
  const wynik = await wyslijPoczte(env, "email-change", { to: nowy, subject: tpl.subject, html: tpl.html });
  if (!wynik.ok) {
    return jsonResponse({ error: "Nie udało się wysłać wiadomości. Spróbuj ponownie." }, 502);
  }
  return jsonResponse({ ok: true, message: "Jeśli adres jest dostępny, wysłaliśmy na niego odsyłacz potwierdzający." });
}
