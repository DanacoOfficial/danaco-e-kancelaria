/**
 * Internal endpointy — wymagają X-Worker-Secret (call z Next.js API routes).
 *
 *   GET  /internal/statystyki — zestawienie dla zaplecza witryny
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

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}


// ─── GET /internal/statystyki ──────────────────────────────────────────
// Zestawienie stanu sprzedaży dla zaplecza. Bez danych osobowych: adresy
// e-mail i treści spraw zostają w bazie, na zewnątrz idą liczby i statusy.
export async function handleStatystyki(request: Request, env: Env): Promise<Response> {
  const provided = request.headers.get("X-Worker-Secret");
  if (!provided || provided !== env.WORKER_SECRET) {
    return json({ error: "Unauthorized" }, 401);
  }

  const [wgStatusu, wgPakietu, ogolem, ostatnie, porzucone, wgKroku] = await Promise.all([
    env.DB.prepare("SELECT status, COUNT(*) AS n FROM cases GROUP BY status").all<{ status: string; n: number }>(),
    env.DB.prepare("SELECT plan, COUNT(*) AS n FROM cases GROUP BY plan").all<{ plan: string; n: number }>(),
    env.DB.prepare(
      `SELECT COUNT(*) AS spraw,
              SUM(CASE WHEN stripe_session_id IS NOT NULL AND stripe_session_id != '' THEN 1 ELSE 0 END) AS oplaconych
       FROM cases`,
    ).first<{ spraw: number; oplaconych: number }>(),
    env.DB.prepare(
      `SELECT id, status, plan, category, created_at,
              (stripe_session_id IS NOT NULL AND stripe_session_id != '') AS oplacona
       FROM cases ORDER BY created_at DESC LIMIT 15`,
    ).all<{ id: string; status: string; plan: string; category: string; created_at: number; oplacona: number }>(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM abandonment WHERE status != 'recovered'").first<{ n: number }>(),
    // Na ktorym kroku formularza ludzie odpadaja — jedyne zrodlo, ktore to
    // widzi, bo dzienniki serwera koncza sie na wejsciu na strone.
    env.DB.prepare(
      "SELECT step, COUNT(*) AS n FROM abandonment GROUP BY step ORDER BY step",
    ).all<{ step: number; n: number }>(),
  ]);

  const naMape = (r: { results?: Array<Record<string, unknown>> }, klucz: string) => {
    const out: Record<string, number> = {};
    for (const w of r.results ?? []) out[String(w[klucz] ?? "?")] = Number(w.n ?? 0);
    return out;
  };

  const spraw = ogolem?.spraw ?? 0;
  const oplaconych = ogolem?.oplaconych ?? 0;

  return json({
    spraw,
    wgStatusu: naMape(wgStatusu, "status"),
    wgPakietu: naMape(wgPakietu, "plan"),
    oplaconych,
    bezPlatnosci: spraw - oplaconych,
    porzucone: porzucone?.n ?? 0,
    porzuceniaWgKroku: (wgKroku.results ?? []).map((r) => ({
      krok: Number(r.step ?? 0),
      ile: Number(r.n ?? 0),
    })),
    ostatnie: (ostatnie.results ?? []).map((c) => ({
      id: String(c.id).slice(0, 8),
      status: c.status,
      plan: c.plan,
      category: c.category,
      created_at: c.created_at,
      oplacona: !!c.oplacona,
    })),
  });
}
