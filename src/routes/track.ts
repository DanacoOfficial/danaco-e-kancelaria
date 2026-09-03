import { Env } from "../index";

// Pierwsza strona, bez zewnetrznej analityki. Zdarzenia leja klienta zapisywane
// do D1 — dane zostaja na infrastrukturze produktu. Tylko biala lista nazw.
const DOZWOLONE = new Set([
  "form_start", "wizard_step", "wizard_step_back",
  "checkout_initiated", "checkout_redirect", "demo_link_sent",
  "case_created", "result_viewed",
  // Zdarzenia decyzyjne — bez nich nie wiadomo, gdzie klient sie zatrzymuje.
  "form_error", "plan_selected", "cennik_cta", "szukaj_otwarte", "asystent_zapytany",
]);

export async function handleTrack(request: Request, env: Env): Promise<Response> {
  try {
    const dlugosc = parseInt(request.headers.get("content-length") || "0", 10);
    if (dlugosc > 4096) return json({ ok: false }, 413);
    const body = await request.json() as { event?: string; sid?: string; props?: Record<string, unknown> };
    const event = (body.event || "").slice(0, 40);
    if (!DOZWOLONE.has(event)) return json({ ok: false, kod: "nieznane_zdarzenie" }, 400);
    const sid = typeof body.sid === "string" ? body.sid.slice(0, 64) : null;
    // Props bez PII — sanityzacja po stronie klienta, tu twardy limit rozmiaru.
    let props: string | null = null;
    if (body.props && typeof body.props === "object") {
      props = JSON.stringify(body.props).slice(0, 1000);
    }
    await env.DB.prepare(
      "INSERT INTO funnel_events (event, session_id, props, created_at) VALUES (?, ?, ?, ?)"
    ).bind(event, sid, props, Date.now()).run();
    return json({ ok: true });
  } catch {
    return json({ ok: false }, 200); // pomiar nigdy nie blokuje klienta
  }
}

function json(o: unknown, status = 200): Response {
  return new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
}
