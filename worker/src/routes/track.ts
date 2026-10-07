import { Env } from "../index";
import { sekretZgodny } from "../lib/auth";
import { ZDARZENIA_SERWERA } from "../lib/lejek";

// Pierwsza strona, bez zewnetrznej analityki. Zdarzenia leja klienta zapisywane
// do D1 — dane zostaja na infrastrukturze produktu. Tylko biala lista nazw.
// Biala lista nazw zdarzen. Uzgodniona z kodem witryny 03.09.2026 — wczesniej
// piec zdarzen wysylanych przez kreator i strone glowna bylo odrzucanych, bo
// wykaz i kod powstawaly niezaleznie. Kazde nowe zdarzenie w witrynie musi
// trafic tutaj, inaczej przepada bez sladu.
export const ZDARZENIA_PRZEGLADARKI: ReadonlySet<string> = new Set([
  // wejscie i kreator zgloszenia
  "wizard_step_enter", "wizard_step_back",
  "category_selected", "subtype_selected", "plan_selected", "form_error",
  // zakup (po zgodzie na cookies analityczne; pelny pomiar zakupu daje ZDARZENIA_SERWERA)
  "checkout_initiated", "checkout_redirect", "demo_link_sent",
  // miejsca decyzyjne poza kreatorem
  "hero_cta_primary_clicked", "hero_cta_demo_clicked",
  "szukaj_otwarte", "asystent_zapytany",
]);

export async function handleTrack(request: Request, env: Env): Promise<Response> {
  try {
    const dlugosc = parseInt(request.headers.get("content-length") || "0", 10);
    if (dlugosc > 4096) return json({ ok: false }, 413);
    const body = await request.json() as { event?: string; sid?: string; props?: Record<string, unknown> };
    const event = (body.event || "").slice(0, 40);
    // Zdarzenia serwerowe tylko z sekretem: przegladarka nie moze fabrykowac zakupow.
    const dozwolone = ZDARZENIA_PRZEGLADARKI.has(event)
      || (ZDARZENIA_SERWERA.has(event) && await sekretZgodny(request, env.WORKER_SECRET));
    if (!dozwolone) return json({ ok: false, kod: "nieznane_zdarzenie" }, 400);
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
