// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { Env } from "../index";
import { sekretZgodny } from "../lib/auth";
import { ZDARZENIA_SERWERA } from "../lib/lejek";
import { wpisLicznika, zliczLejek } from "../lib/licznik-lejka";

// Lejek klienta w D1, bez zewnętrznej analityki; tylko biała lista nazw. Nowe zdarzenie witryny musi trafić tutaj.
export const ZDARZENIA_PRZEGLADARKI: ReadonlySet<string> = new Set([
  "wizard_step_enter", "wizard_step_back",
  "category_selected", "subtype_selected", "plan_selected", "form_error",
  "optional_questions_done", "optional_questions_skipped",
  "checkout_initiated", "checkout_redirect",
  "hero_cta_primary_clicked", "hero_cta_demo_clicked", "hero_konto_clicked",
  "szukaj_otwarte", "asystent_zapytany",
  "lp_viewed", "lp_cta_clicked",
  "kontakt_firmowy_start", "kontakt_firmowy_wyslany", "kontakt_firmowy_blad",
  "strona_czas",
]);

const SZEROKOSCI_OKNA = new Set(["<480", "480-767", "768-1023", "1024-1439", "1440+"]);
const NAZWA_UTM = /^[A-Za-z0-9_.+ -]{1,40}$/;
const DOMENA = /^[a-z0-9.-]{1,80}$/i;
const SCIEZKA = /^\/[A-Za-z0-9_\-./:%~]{0,119}$/;

function liczba(wartosc: unknown, maks: number): number | null {
  return typeof wartosc === "number" && Number.isFinite(wartosc) ? Math.max(0, Math.min(maks, Math.round(wartosc))) : null;
}

/** Pola pomiaru czasu na stronie z białej listy; ścieżka bez parametrów i fragmentu. Brak obowiązkowych pól = null. */
export function propsPomiaruCzasu(surowe: unknown): Record<string, unknown> | null {
  if (!surowe || typeof surowe !== "object") return null;
  const p = surowe as Record<string, unknown>;
  const sciezka = typeof p.p === "string" ? p.p : "";
  const czas = liczba(p.t, 14400);
  const przewiniecie = liczba(p.s, 100);
  if (!SCIEZKA.test(sciezka) || czas === null || czas < 1 || przewiniecie === null) return null;
  const wynik: Record<string, unknown> = { p: sciezka, t: czas, s: przewiniecie };
  if (typeof p.o === "string" && SZEROKOSCI_OKNA.has(p.o)) wynik.o = p.o;
  if (typeof p.r === "string" && DOMENA.test(p.r)) wynik.r = p.r;
  if (p.u && typeof p.u === "object") {
    const utm: Record<string, string> = {};
    for (const nazwa of ["utm_source", "utm_medium", "utm_campaign"]) {
      const wartosc = (p.u as Record<string, unknown>)[nazwa];
      if (typeof wartosc === "string" && NAZWA_UTM.test(wartosc)) utm[nazwa] = wartosc;
    }
    if (Object.keys(utm).length) wynik.u = utm;
  }
  return wynik;
}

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
    let sid = typeof body.sid === "string" ? body.sid.slice(0, 64) : null;
    // Props bez PII — sanityzacja po stronie klienta, tu twardy limit rozmiaru.
    let props: string | null = null;
    if (event === "strona_czas") {
      // Pomiar czasu nie łączy odsłon: bez identyfikatora sesji, pola tylko z białej listy.
      const pomiar = propsPomiaruCzasu(body.props);
      if (!pomiar) return json({ ok: false, kod: "nieprawidlowe_dane" }, 400);
      sid = null;
      props = JSON.stringify(pomiar);
    } else if (body.props && typeof body.props === "object") {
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

/**
 * POST /licznik — anonimowy licznik lejka bez zgody na cookies: nie czyta identyfikatora sesji, nagłówków z adresem IP
 * ani adresu strony; z treści bierze wyłącznie zdarzenie, kanał, kampanię i krok z białej listy (lib/licznik-lejka.ts).
 */
export async function handleLicznik(request: Request, env: Env): Promise<Response> {
  try {
    const dlugosc = parseInt(request.headers.get("content-length") || "0", 10);
    if (dlugosc > 1024) return json({ ok: false }, 413);
    const wpis = wpisLicznika(await request.json());
    if (!wpis) return json({ ok: false, kod: "nieznane_zdarzenie" }, 400);
    await zliczLejek(env, wpis);
    return json({ ok: true });
  } catch {
    return json({ ok: false }, 200); // pomiar nigdy nie blokuje klienta
  }
}

function json(o: unknown, status = 200): Response {
  return new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
}
