// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Env } from "../index";
import { sekretZgodny } from "../lib/auth";

function json(o: unknown, status = 200): Response {
  return new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
}

/**
 * GET /internal/dziennik (X-Worker-Secret): wpisy dziennika zdarzeń bez danych osobowych.
 * Parametry: poziom (info|warn|error), zdarzenie (przedrostek, np. platnosc.), sprawa (8 znaków),
 * od (ms), limit (do 200), podsumowanie=1 (liczby wg zdarzenia i poziomu zamiast wpisów).
 */
export async function handleDziennik(request: Request, env: Env): Promise<Response> {
  if (!(await sekretZgodny(request, env.WORKER_SECRET))) {
    return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  }
  const q = new URL(request.url).searchParams;
  const warunki: string[] = [];
  const wartosci: (string | number)[] = [];
  const poziom = (q.get("poziom") || "").trim();
  if (["info", "warn", "error"].includes(poziom)) { warunki.push("poziom = ?"); wartosci.push(poziom); }
  const przedrostek = (q.get("zdarzenie") || "").trim().replace(/[%_]/g, "");
  if (przedrostek) { warunki.push("zdarzenie LIKE ?"); wartosci.push(`${przedrostek}%`); }
  const sprawa = (q.get("sprawa") || "").trim().replace(/[^0-9a-f-]/gi, "").slice(0, 8);
  if (sprawa) { warunki.push("sprawa = ?"); wartosci.push(sprawa); }
  const od = Number(q.get("od") || 0);
  if (Number.isFinite(od) && od > 0) { warunki.push("created_at >= ?"); wartosci.push(od); }
  const gdzie = warunki.length ? `WHERE ${warunki.join(" AND ")}` : "";

  try {
    if (q.get("podsumowanie") === "1") {
      const wynik = await env.DB.prepare(
        `SELECT zdarzenie, poziom, kod, COUNT(*) AS n FROM dziennik_zdarzen ${gdzie}
         GROUP BY zdarzenie, poziom, kod ORDER BY n DESC LIMIT 100`,
      ).bind(...wartosci).all<{ zdarzenie: string; poziom: string; kod: string | null; n: number }>();
      return json({ ok: true, podsumowanie: wynik.results ?? [] });
    }
    const limit = Math.min(Math.max(Number(q.get("limit")) || 50, 1), 200);
    const wynik = await env.DB.prepare(
      `SELECT id, created_at, poziom, zdarzenie, sprawa, kod, czas_ms, szczegoly FROM dziennik_zdarzen ${gdzie}
       ORDER BY created_at DESC, id DESC LIMIT ?`,
    ).bind(...wartosci, limit).all();
    return json({ ok: true, ile: wynik.results?.length ?? 0, wpisy: wynik.results ?? [] });
  } catch {
    return json({ ok: false, kod: "blad_bazy" }, 500);
  }
}
