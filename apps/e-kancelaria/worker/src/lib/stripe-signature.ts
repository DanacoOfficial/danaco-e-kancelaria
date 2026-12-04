// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Weryfikacja nagłówka Stripe-Signature (D12): `t=<s>,v1=<hex>[,v1=…]`, HMAC-SHA256(sekret, `${t}.${ciało}`).
// Kilka v1 = rotacja sekretu; wystarczy zgodność jednego. Tolerancja 300 s chroni przed powtórką.
export const SIGNATURE_TOLERANCE_S = 300;

export type SignatureResult = "ok" | "missing_header" | "bad_header" | "expired" | "mismatch" | "missing_secret";

const enc = new TextEncoder();

async function hmacHex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function parseSignatureHeader(header: string): { t: number; v1: string[] } | null {
  let t: number | null = null;
  const v1: string[] = [];
  for (const part of header.split(",")) {
    const i = part.indexOf("=");
    if (i <= 0) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    if (key === "t" && /^\d{1,12}$/.test(value)) t = Number(value);
    else if (key === "v1" && /^[0-9a-f]{64}$/i.test(value)) v1.push(value.toLowerCase());
  }
  return t === null || !v1.length ? null : { t, v1 };
}

// Sekret przycinany: plik wgrany przez `wrangler secret put` bywa zakończony znakiem nowego wiersza.
export async function verifyStripeSignature(
  rawBody: string, header: string | null, secret: string | undefined,
  now = Math.floor(Date.now() / 1000), tolerance = SIGNATURE_TOLERANCE_S,
): Promise<SignatureResult> {
  const s = (secret ?? "").trim();
  if (!s) return "missing_secret";
  if (!header) return "missing_header";
  const parsed = parseSignatureHeader(header);
  if (!parsed) return "bad_header";
  if (Math.abs(now - parsed.t) > tolerance) return "expired";
  const expected = await hmacHex(s, `${parsed.t}.${rawBody}`);
  return parsed.v1.some((sig) => constantTimeEqual(sig, expected)) ? "ok" : "mismatch";
}
