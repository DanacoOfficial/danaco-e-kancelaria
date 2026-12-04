// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { createHmac, timingSafeEqual } from "crypto";

/**
 * Weryfikacja podpisu Stripe webhook.
 *
 * Stripe signature header format: `t=TIMESTAMP,v1=SIG,v1=SIG2`
 * gdzie SIG = HMAC-SHA256(secret, `${timestamp}.${payload}`)
 *
 * @param payload — surowe body request (string)
 * @param sigHeader — wartość z headera `stripe-signature`
 * @param secret — klucz webhook z dashboard.stripe.com
 * @returns true jeśli podpis się zgadza (constant-time compare)
 */
/** Dopuszczalna różnica między znacznikiem `t` a zegarem serwera (jak w bibliotece Stripe). */
export const TOLERANCJA_PODPISU_S = 300;

export function verifyStripeSignature(
  payload: string,
  sigHeader: string,
  secret: string,
  teraz: number = Math.floor(Date.now() / 1000),
): boolean {
  const parts = sigHeader.split(",").reduce<Record<string, string[]>>(
    (acc, part) => {
      const idx = part.indexOf("=");
      if (idx === -1) return acc;
      const k = part.slice(0, idx);
      const v = part.slice(idx + 1);
      acc[k] = acc[k] ? [...acc[k], v] : [v];
      return acc;
    },
    {},
  );

  const timestamp = parts["t"]?.[0];
  const signatures = parts["v1"] ?? [];

  if (!timestamp || signatures.length === 0) return false;
  // Bez kontroli czasu przechwycone zdarzenie dało się odtworzyć dowolnie później.
  const t = Number(timestamp);
  if (!Number.isInteger(t) || Math.abs(teraz - t) > TOLERANCJA_PODPISU_S) return false;

  const signedPayload = `${timestamp}.${payload}`;
  const expected = createHmac("sha256", secret)
    .update(signedPayload, "utf8")
    .digest("hex");

  return signatures.some((sig) => {
    try {
      const a = Buffer.from(sig);
      const b = Buffer.from(expected);
      if (a.length !== b.length) return false;
      return timingSafeEqual(a, b);
    } catch {
      return false;
    }
  });
}

/**
 * Helper do testowego generowania prawidłowego Stripe signature.
 * Przydatne w testach — nie używać w produkcji.
 */
export function generateStripeSignatureForTest(
  payload: string,
  secret: string,
  timestamp?: number,
): string {
  const t = timestamp ?? Math.floor(Date.now() / 1000);
  const signedPayload = `${t}.${payload}`;
  const sig = createHmac("sha256", secret)
    .update(signedPayload, "utf8")
    .digest("hex");
  return `t=${t},v1=${sig}`;
}
