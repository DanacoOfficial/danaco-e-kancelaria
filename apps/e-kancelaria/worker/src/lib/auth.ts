// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Auth — JWT (HS256) + magic link token hashing.
 *
 * JWT używany jako session cookie po verify.
 * Magic link tokeny przechowujemy w D1 jako SHA-256 hash — plaintext token w URL.
 */

const JWT_ALG = "HS256";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 dni — dokumenty sadowe

export interface JwtPayload {
  sub: string;         // user_id
  email: string;
  iat: number;
  exp: number;
}

// ─── Base64url helpers ─────────────────────────────────────────────────
function b64urlEncode(data: ArrayBuffer | Uint8Array): string {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlDecodeToString(s: string): string {
  const pad = 4 - (s.length % 4);
  const padded = s.replace(/-/g, "+").replace(/_/g, "/") + (pad < 4 ? "=".repeat(pad) : "");
  return atob(padded);
}
function b64urlEncodeString(s: string): string {
  return b64urlEncode(new TextEncoder().encode(s));
}

// ─── HMAC-SHA256 ───────────────────────────────────────────────────────
async function hmacSha256(key: string, data: string): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(data));
  return new Uint8Array(sig);
}

// ─── JWT sign / verify ─────────────────────────────────────────────────
export async function signJwt(payload: Omit<JwtPayload, "iat" | "exp">, secret: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const full: JwtPayload = { ...payload, iat: now, exp: now + SESSION_TTL_SECONDS };
  const header = b64urlEncodeString(JSON.stringify({ alg: JWT_ALG, typ: "JWT" }));
  const body = b64urlEncodeString(JSON.stringify(full));
  const sig = b64urlEncode(await hmacSha256(secret, `${header}.${body}`));
  return `${header}.${body}.${sig}`;
}

export async function verifyJwt(token: string, secret: string): Promise<JwtPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = b64urlEncode(await hmacSha256(secret, `${header}.${body}`));
  if (!(await rowneStalyCzas(expectedSig, sig))) return null;
  try {
    const payload = JSON.parse(b64urlDecodeToString(body)) as JwtPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

// ─── Magic link token handling ─────────────────────────────────────────
/** Generates random 32-byte token (URL-safe base64) + its SHA-256 hash (hex). */
export async function createMagicToken(): Promise<{ plaintext: string; hash: string }> {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const plaintext = b64urlEncode(bytes);
  const hash = await sha256Hex(plaintext);
  return { plaintext, hash };
}

/**
 * Porównanie w stałym czasie (BEZ-6): skróty SHA-256 obu wartości porównywane
 * bajt po bajcie bez wczesnego wyjścia, więc czas nie zależy od wspólnego prefiksu.
 */
export async function rowneStalyCzas(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const bx = new Uint8Array(x);
  const by = new Uint8Array(y);
  let roznica = 0;
  for (let i = 0; i < bx.length; i++) roznica |= bx[i] ^ by[i];
  return roznica === 0;
}

/** Nagłówek X-Worker-Secret zgodny z sekretem; brak sekretu albo nagłówka = odmowa. */
export async function sekretZgodny(request: Request, sekret: string | undefined): Promise<boolean> {
  const podany = request.headers.get("X-Worker-Secret");
  if (!sekret || !podany) return false;
  return rowneStalyCzas(podany, sekret);
}

export async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ─── Cookie helpers ────────────────────────────────────────────────────
export function sessionCookie(jwt: string): string {
  return [
    `ek_session=${jwt}`,
    "Path=/",
    "HttpOnly",
    "Secure",
    "SameSite=Lax",
    `Max-Age=${SESSION_TTL_SECONDS}`,
    "Domain=.e-kancelaria.app",
  ].join("; ");
}

export function clearSessionCookie(): string {
  return [
    "ek_session=",
    "Path=/",
    "HttpOnly",
    "Secure",
    "SameSite=Lax",
    "Max-Age=0",
    "Domain=.e-kancelaria.app",
  ].join("; ");
}

export function readSessionFromRequest(request: Request): string | null {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/(?:^|;\s*)ek_session=([^;]+)/);
  if (!match) return null;
  // Uszkodzone kodowanie ciasteczka to brak sesji, nie wyjątek (500) w każdej trasie konta.
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

/**
 * Unieważnianie sesji po stronie serwera (BEZ-9): wylogowanie i zmiana adresu e-mail ustawiają
 * users.sesje_od (sekundy). JWT wystawiony nie później niż w tej sekundzie przestaje działać,
 * mimo że podpis i termin są jeszcze ważne. Brak konta albo błąd odczytu (także niewykonana
 * migracja) odmawia sesji: stanu unieważnienia nie da się wtedy potwierdzić (SEC-02).
 */
export async function sesjaWazna(db: D1Database, payload: JwtPayload): Promise<boolean> {
  try {
    const wiersz = await db
      .prepare("SELECT sesje_od FROM users WHERE id = ?")
      .bind(payload.sub)
      .first<{ sesje_od: number | null }>();
    if (!wiersz) return false;
    if (wiersz.sesje_od == null) return true;
    return payload.iat > wiersz.sesje_od;
  } catch (blad) {
    console.error("sesjaWazna: odczyt sesje_od nieudany", blad);
    return false;
  }
}

/** Unieważnia wszystkie sesje konta wystawione nie później niż o podanej sekundzie; false = zapis nieudany. */
export async function uniewaznijSesje(db: D1Database, userId: string, odSekundy: number): Promise<boolean> {
  try {
    const wynik = await db.prepare("UPDATE users SET sesje_od = ? WHERE id = ?").bind(odSekundy, userId).run();
    return (wynik.meta?.changes ?? 0) > 0;
  } catch (blad) {
    console.error("uniewaznijSesje: zapis sesje_od nieudany", blad);
    return false;
  }
}

/**
 * Helper: verify request cookie and return user payload, or null.
 * Z bazą (`db`) sprawdza dodatkowo unieważnienie sesji; trasy dotyczące konta i wyniku podają ją zawsze.
 */
export async function authenticate(request: Request, secret: string, db?: D1Database): Promise<JwtPayload | null> {
  const token = readSessionFromRequest(request);
  if (!token) return null;
  const payload = await verifyJwt(token, secret);
  if (!payload) return null;
  if (db && !(await sesjaWazna(db, payload))) return null;
  return payload;
}
