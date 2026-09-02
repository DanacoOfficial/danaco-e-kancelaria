/**
 * Internal endpointy — wymagają X-Worker-Secret (call z Next.js API routes).
 *
 *   POST /internal/loyalty-discount
 *     { email, baseAmount }  // baseAmount w groszach
 *     → { finalAmount, discountGrosze, discountPercent, tier, applied, reason }
 *
 * Reguły:
 *   - position = paidCasesCount + 1 (licznik nowej sprawy po płatności)
 *   - position % 10 === 5 → -50% (tier "half")
 *   - position % 10 === 0 → sprawa za 1 zł (tier "symbolic", wymaga Stripe min. amount)
 *   - wymaga isActive (last_active_at w ostatnich 12 mc)
 *   - jeśli user nie istnieje → no discount (pierwsza sprawa na tym emailu)
 */

import { Env } from "../index";

const ACTIVE_WINDOW_MS = 365 * 24 * 60 * 60 * 1000;
const SYMBOLIC_PRICE_GROSZE = 100; // 1 zł — min. Stripe amount

export async function handleLoyaltyDiscount(request: Request, env: Env): Promise<Response> {
  // Weryfikacja shared secret
  const provided = request.headers.get("X-Worker-Secret");
  if (!provided || provided !== env.WORKER_SECRET) {
    return json({ error: "Unauthorized" }, 401);
  }

  let input: { email?: string; baseAmount?: number };
  try {
    input = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const email = (input.email || "").trim().toLowerCase();
  const baseAmount = Number(input.baseAmount || 0);
  if (!email || baseAmount <= 0 || !Number.isInteger(baseAmount)) {
    return json({ error: "Invalid input" }, 400);
  }

  const user = await env.DB
    .prepare("SELECT id, paid_cases_count, last_active_at FROM users WHERE email = ?")
    .bind(email)
    .first<{ id: string; paid_cases_count: number; last_active_at: number | null }>();

  // Brak usera = pierwsza sprawa = bez zniżki
  if (!user) {
    return json({
      finalAmount: baseAmount,
      discountGrosze: 0,
      discountPercent: 0,
      tier: null,
      applied: false,
      reason: "no_user",
    });
  }

  const isActive = user.last_active_at && Date.now() - user.last_active_at < ACTIVE_WINDOW_MS;
  if (!isActive) {
    return json({
      finalAmount: baseAmount,
      discountGrosze: 0,
      discountPercent: 0,
      tier: null,
      applied: false,
      reason: "inactive_account",
    });
  }

  const position = user.paid_cases_count + 1;
  const mod = position % 10;

  if (mod === 5) {
    const discountGrosze = Math.floor(baseAmount / 2);
    return json({
      finalAmount: baseAmount - discountGrosze,
      discountGrosze,
      discountPercent: 50,
      tier: "half",
      applied: true,
      reason: `position_${position}`,
    });
  }

  if (mod === 0) {
    // 10. sprawa = symboliczne 1 zł (minimum Stripe)
    const finalAmount = Math.min(baseAmount, SYMBOLIC_PRICE_GROSZE);
    const discountGrosze = baseAmount - finalAmount;
    return json({
      finalAmount,
      discountGrosze,
      discountPercent: Math.round((discountGrosze / baseAmount) * 100),
      tier: "symbolic",
      applied: true,
      reason: `position_${position}`,
    });
  }

  return json({
    finalAmount: baseAmount,
    discountGrosze: 0,
    discountPercent: 0,
    tier: null,
    applied: false,
    reason: `position_${position}_no_reward`,
  });
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
