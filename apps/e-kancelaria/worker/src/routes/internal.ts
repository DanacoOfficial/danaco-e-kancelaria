// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Internal endpointy — wymagają X-Worker-Secret (call z Next.js API routes).
 *
 *   GET  /internal/statystyki — zestawienie dla zaplecza witryny (liczby i statusy, bez danych osobowych)
 *   POST /internal/checkout/verify-case — potwierdzenie tokenu/emaila zgłoszenia dla kasy
 *
 * Rabat lojalnościowy (co piąta i dziesiąta sprawa) został wycofany; cenę pakietu
 * ustala wyłącznie cennik (lib/oferta.ts), a licznik paid_cases_count służy tylko do
 * wyświetlenia w panelu.
 */

import { Env } from "../index";
import { rowneStalyCzas, sekretZgodny } from "../lib/auth";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * POST /internal/checkout/verify-case — prywatna weryfikacja sprawy dla kasy.
 * Nie zwracamy danych sprawy ani tokenu. Token i e-mail muszą pasować do rekordu,
 * a klient Next dostaje wyłącznie status i informację, czy to sprawa dokupienia.
 */
export async function handleWeryfikacjaSprawyDoKasy(request: Request, env: Env): Promise<Response> {
  if (!(await sekretZgodny(request, env.WORKER_SECRET))) return json({ ok: false }, 401);

  const length = Number(request.headers.get("content-length") || 0);
  if (length > 4096) return json({ ok: false }, 413);
  let body: { caseId?: unknown; accessToken?: unknown; email?: unknown };
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 4096) return json({ ok: false }, 413);
    body = JSON.parse(raw) as typeof body;
  } catch {
    return json({ ok: false }, 400);
  }
  const caseId = typeof body.caseId === "string" ? body.caseId : "";
  const accessToken = typeof body.accessToken === "string" ? body.accessToken : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!/^[0-9a-f-]{36}$/i.test(caseId) || !/^[0-9a-f]{64}$/i.test(accessToken) || email.length > 254) {
    return json({ ok: false }, 404);
  }

  const row = await env.DB.prepare(
    "SELECT access_token, email, status, parent_case_id, plan, platnosc FROM cases WHERE id = ?",
  ).bind(caseId).first<{
    access_token: string | null; email: string; status: string;
    parent_case_id: string | null; plan: string | null; platnosc: string | null;
  }>();
  if (!row || !row.access_token || row.email.trim().toLowerCase() !== email
    || !(await rowneStalyCzas(accessToken, row.access_token))) {
    return json({ ok: false }, 404);
  }
  return json({
    ok: true,
    status: row.status,
    dokupienie: row.parent_case_id ? row.plan : null,
    platnosc: row.platnosc ?? null,
    rodzic: row.parent_case_id ?? null,
  });
}


// ─── GET /internal/statystyki ──────────────────────────────────────────
// Zestawienie stanu sprzedaży dla zaplecza. Bez danych osobowych: adresy
// e-mail i treści spraw zostają w bazie, na zewnątrz idą liczby i statusy.
export async function handleStatystyki(request: Request, env: Env): Promise<Response> {
  if (!(await sekretZgodny(request, env.WORKER_SECRET))) {
    return json({ error: "Unauthorized" }, 401);
  }

  // Okno raportu: 30 dni. Zdarzenia leja zbieraja sie od 03.09.2026.
  const progOkna = Date.now() - 30 * 24 * 60 * 60 * 1000;

  const [wgStatusu, wgPakietu, ogolem, ostatnie, porzucone, wgKroku,
         zdarzenia, zdarzeniaDzien, bledyFormularza, kasaNieudana,
         biegiEngine, biegiKonta, poczta, pocztaNieudane, bezOrzecznictwa] = await Promise.all([
    env.DB.prepare("SELECT status, COUNT(*) AS n FROM cases GROUP BY status").all<{ status: string; n: number }>(),
    env.DB.prepare("SELECT plan, COUNT(*) AS n FROM cases GROUP BY plan").all<{ plan: string; n: number }>(),
    env.DB.prepare(
      `SELECT COUNT(*) AS spraw,
              SUM(CASE WHEN platnosc = 'oplacona' THEN 1 ELSE 0 END) AS oplaconych,
              SUM(CASE WHEN platnosc = 'oczekuje' THEN 1 ELSE 0 END) AS oczekujacych,
              SUM(CASE WHEN platnosc LIKE 'zwrocona%' THEN 1 ELSE 0 END) AS zwroconych,
              SUM(CASE WHEN platnosc = 'do_wyjasnienia' THEN 1 ELSE 0 END) AS do_wyjasnienia
       FROM cases`,
    ).first<{ spraw: number; oplaconych: number | null; oczekujacych: number | null; zwroconych: number | null; do_wyjasnienia: number | null }>(),
    env.DB.prepare(
      `SELECT id, status, plan, category, created_at,
              (platnosc = 'oplacona') AS oplacona
       FROM cases ORDER BY created_at DESC LIMIT 15`,
    ).all<{ id: string; status: string; plan: string; category: string; created_at: number; oplacona: number }>(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM abandonment WHERE status != 'recovered'").first<{ n: number }>(),
    // Na ktorym kroku formularza ludzie odpadaja — jedyne zrodlo, ktore to
    // widzi, bo dzienniki serwera koncza sie na wejsciu na strone.
    env.DB.prepare(
      "SELECT step, COUNT(*) AS n FROM abandonment GROUP BY step ORDER BY step",
    ).all<{ step: number; n: number }>(),
    // Zdarzenia leja z przegladarki — jedyne zrodlo, ktore pokazuje klikniecia
    // i zawracanie w kreatorze. Dzienniki serwera widza tylko wejscia na strony.
    env.DB.prepare(
      "SELECT event, COUNT(*) AS n FROM funnel_events WHERE created_at > ? GROUP BY event ORDER BY n DESC",
    ).bind(progOkna).all<{ event: string; n: number }>(),
    env.DB.prepare(
      `SELECT date(created_at / 1000, 'unixepoch') AS dzien, COUNT(*) AS n
       FROM funnel_events WHERE created_at > ?
       GROUP BY dzien ORDER BY dzien DESC LIMIT 30`,
    ).bind(progOkna).all<{ dzien: string; n: number }>(),
    // Bledy formularza: co dokladnie odrzucilo klienta i na ktorym kroku.
    env.DB.prepare(
      `SELECT props, COUNT(*) AS n FROM funnel_events
       WHERE event = 'form_error' AND created_at > ?
       GROUP BY props ORDER BY n DESC LIMIT 20`,
    ).bind(progOkna).all<{ props: string; n: number }>(),
    // Nieudane przejscia do kasy: rozpoczete minus przekierowane do Stripe.
    env.DB.prepare(
      `SELECT
         SUM(CASE WHEN event = 'checkout_initiated' THEN 1 ELSE 0 END) AS rozpoczete,
         SUM(CASE WHEN event = 'checkout_redirect' THEN 1 ELSE 0 END) AS przekierowane
       FROM funnel_events WHERE created_at > ?`,
    ).bind(progOkna).first<{ rozpoczete: number; przekierowane: number }>(),
    // Biegi engine: ile, ile udanych, ile trwa przecietnie. Rejestr zbiera
    // udane biegi od 03.09.2026 — wczesniej wylacznie awarie.
    env.DB.prepare(
      `SELECT COUNT(*) AS ile,
              SUM(CASE WHEN ok = 1 THEN 1 ELSE 0 END) AS udanych,
              AVG(CASE WHEN ok = 1 THEN czas_ms END) AS sredni_ms,
              MAX(CASE WHEN ok = 1 THEN czas_ms END) AS najdluzszy_ms
       FROM analizy_cli WHERE created_at > ?`,
    ).bind(progOkna).first<{ ile: number; udanych: number; sredni_ms: number | null; najdluzszy_ms: number | null }>(),
    // Rozklad na konta abonamentowe — ktore z czterech w rotacji pracuje najwiecej.
    env.DB.prepare(
      `SELECT COALESCE(konto, 'nieznane') AS konto, COUNT(*) AS n
       FROM analizy_cli WHERE created_at > ? GROUP BY konto ORDER BY n DESC`,
    ).bind(progOkna).all<{ konto: string; n: number }>(),
    // Poczta: nieudany odsylacz logowania albo powiadomienie o wyniku to utrata
    // klienta, ktorej do 04.09.2026 nie widzial nikt poza console.error.
    env.DB.prepare(
      `SELECT COUNT(*) AS ile, SUM(CASE WHEN ok = 1 THEN 1 ELSE 0 END) AS udanych
       FROM poczta_dziennik WHERE created_at > ?`,
    ).bind(progOkna).first<{ ile: number; udanych: number }>(),
    env.DB.prepare(
      `SELECT rodzaj, adres, blad, created_at FROM poczta_dziennik
       WHERE ok = 0 AND created_at > ? ORDER BY created_at DESC LIMIT 10`,
    ).bind(progOkna).all<{ rodzaj: string; adres: string; blad: string | null; created_at: number }>(),
    // Analiza bez ani jednego orzeczenia to zwykle bieg, w ktorym baza LEX padla
    // w trakcie (04.09.2026: OOM na danaco-data zabil proxy w polowie analizy).
    env.DB.prepare(
      `SELECT COUNT(*) AS n FROM cases
       WHERE status = 'completed' AND updated_at > ?
         AND json_valid(result) AND COALESCE(json_array_length(json_extract(result, '$.rulings')), 0) = 0`,
    ).bind(progOkna).first<{ n: number }>(),
  ]);

  // Pomiar czasu na stronie (public/_o.js): najczęściej mierzone podstrony ze średnim czasem i zasięgiem przewinięcia.
  const czasNaStronie = await env.DB.prepare(
    `SELECT json_extract(props, '$.p') AS strona, COUNT(*) AS n,
            AVG(json_extract(props, '$.t')) AS czas, AVG(json_extract(props, '$.s')) AS przewiniecie
     FROM funnel_events WHERE event = 'strona_czas' AND created_at > ? AND json_valid(props)
     GROUP BY strona ORDER BY n DESC LIMIT 15`,
  ).bind(progOkna).all<{ strona: string | null; n: number; czas: number | null; przewiniecie: number | null }>();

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
    oczekujacych: Number(ogolem?.oczekujacych ?? 0),
    zwroconych: Number(ogolem?.zwroconych ?? 0),
    doWyjasnienia: Number(ogolem?.do_wyjasnienia ?? 0),
    bezPlatnosci: spraw - oplaconych,
    porzucone: porzucone?.n ?? 0,
    porzuceniaWgKroku: (wgKroku.results ?? []).map((r) => ({
      krok: Number(r.step ?? 0),
      ile: Number(r.n ?? 0),
    })),
    lejek: {
      wgZdarzenia: naMape(zdarzenia, "event"),
      wgDnia: (zdarzeniaDzien.results ?? []).map((r) => ({
        dzien: String(r.dzien ?? ""),
        ile: Number(r.n ?? 0),
      })),
      kasaRozpoczete: Number(kasaNieudana?.rozpoczete ?? 0),
      kasaPrzekierowane: Number(kasaNieudana?.przekierowane ?? 0),
      kasaNieudane:
        Number(kasaNieudana?.rozpoczete ?? 0) - Number(kasaNieudana?.przekierowane ?? 0),
    },
    czasNaStronie: (czasNaStronie.results ?? []).map((r) => ({
      strona: String(r.strona ?? "?"),
      pomiarow: Number(r.n ?? 0),
      sredniCzasS: Math.round(Number(r.czas ?? 0)),
      sredniZasiegPrzewiniecia: Math.round(Number(r.przewiniecie ?? 0)),
    })),
    engine: {
      biegow: Number(biegiEngine?.ile ?? 0),
      udanych: Number(biegiEngine?.udanych ?? 0),
      nieudanych: Number(biegiEngine?.ile ?? 0) - Number(biegiEngine?.udanych ?? 0),
      sredniCzasMs: biegiEngine?.sredni_ms ? Math.round(biegiEngine.sredni_ms) : null,
      najdluzszyMs: biegiEngine?.najdluzszy_ms ?? null,
      wgKonta: naMape(biegiKonta, "konto"),
      bezOrzecznictwa: Number(bezOrzecznictwa?.n ?? 0),
    },
    poczta: {
      wyslanych: Number(poczta?.ile ?? 0),
      nieudanych: Number(poczta?.ile ?? 0) - Number(poczta?.udanych ?? 0),
      ostatnieNieudane: (pocztaNieudane.results ?? []).map((r) => ({
        rodzaj: String(r.rodzaj ?? ""),
        adres: String(r.adres ?? "").replace(/^(.{2}).*(@.*)$/, "$1…$2"),
        blad: String(r.blad ?? "").slice(0, 160),
        kiedy: Number(r.created_at ?? 0),
      })),
    },
    bledyFormularza: (bledyFormularza.results ?? []).map((r) => ({
      szczegoly: String(r.props ?? "").slice(0, 200),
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
