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
 * @param toleranceS — dopuszczalna różnica między `t` a zegarem serwera (BEZ-3, jak w bibliotece Stripe: 300 s)
 * @returns true jeśli podpis się zgadza (constant-time compare) i jest świeży
 */
export function verifyStripeSignature(
  payload: string,
  sigHeader: string,
  secret: string,
  toleranceS = 300,
  nowS: number = Math.floor(Date.now() / 1000),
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
  if (!/^\d+$/.test(timestamp) || Math.abs(nowS - Number(timestamp)) > toleranceS) return false;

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
