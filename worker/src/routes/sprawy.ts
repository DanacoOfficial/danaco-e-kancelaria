import { Env } from "../index";
import { sekretZgodny } from "../lib/auth";
import { analyzeCase } from "./analyze";
import { blad as bladDziennika } from "../lib/dziennik";

/**
 * Wykaz spraw dla sekcji administracji — z filtrowaniem.
 *
 * Osobno od /internal/statystyki, bo tamten punkt zwraca skrot na przeglad,
 * a tutaj potrzebna jest lista, po ktorej da sie szukac. Zwraca identyfikator
 * w calosci: administrator musi moc odnalezc sprawe w bazie, a punkt i tak
 * jest za sekretem.
 */
export async function handleSprawy(request: Request, env: Env): Promise<Response> {
  if (!(await sekretZgodny(request, env.WORKER_SECRET))) {
    return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  }

  const url = new URL(request.url);
  const status = (url.searchParams.get("status") || "").trim();
  const pakiet = (url.searchParams.get("pakiet") || "").trim();
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 50), 1), 200);

  const warunki: string[] = [];
  const wartosci: string[] = [];
  if (status) { warunki.push("status = ?"); wartosci.push(status); }
  if (pakiet) { warunki.push("plan = ?"); wartosci.push(pakiet); }
  const gdzie = warunki.length ? `WHERE ${warunki.join(" AND ")}` : "";

  try {
    const wynik = await env.DB.prepare(
      `SELECT id, status, plan, category, subtype, created_at, updated_at,
              (stripe_session_id IS NOT NULL AND stripe_session_id != '') AS oplacona
       FROM cases ${gdzie} ORDER BY created_at DESC LIMIT ?`,
    ).bind(...wartosci, limit).all<{
      id: string; status: string; plan: string; category: string;
      subtype: string | null; created_at: number; updated_at: number; oplacona: number;
    }>();

    return json({
      ok: true,
      ile: wynik.results?.length ?? 0,
      sprawy: (wynik.results ?? []).map((c) => ({
        id: c.id,
        status: c.status,
        pakiet: c.plan,
        kategoria: c.category,
        podtyp: c.subtype,
        utworzona: c.created_at,
        zmieniona: c.updated_at,
        oplacona: !!c.oplacona,
      })),
    });
  } catch (blad) {
    await bladDziennika(env, "wykaz_spraw", blad);
    return json({ ok: false, kod: "blad_bazy" }, 500);
  }
}

/**
 * Ponowne uruchomienie analizy dla sprawy, ktora utknela albo skonczyla sie
 * bledem. Nie tworzy nowej platnosci i nie zmienia pakietu — powtarza to samo
 * zlecenie na tych samych danych.
 */
export async function handlePonow(request: Request, env: Env): Promise<Response> {
  if (!(await sekretZgodny(request, env.WORKER_SECRET))) {
    return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  }

  let dane: { sprawa?: string };
  try {
    dane = await request.json();
  } catch {
    return json({ ok: false, kod: "zle_zadanie" }, 400);
  }
  const sprawa = String(dane.sprawa ?? "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sprawa)) {
    return json({ ok: false, kod: "zly_identyfikator" }, 400);
  }

  const wiersz = await env.DB
    .prepare("SELECT id, status FROM cases WHERE id = ?")
    .bind(sprawa)
    .first<{ id: string; status: string }>();
  if (!wiersz) return json({ ok: false, kod: "nie_znaleziono" }, 404);

  // Ponowienie ma sens dla spraw zatrzymanych. Zakonczonej nie ruszamy —
  // klient ma juz wynik i nadpisanie go byloby strata.
  if (wiersz.status === "completed") {
    return json({ ok: false, kod: "juz_zakonczona" }, 409);
  }

  // Analiza rusza od razu, w tle. Ustawienie samego statusu nic by nie dalo:
  // straznik z zegara podejmuje wylacznie sprawy wiszace w 'analyzing', wiec
  // sprawa oznaczona jako oplacona czekalaby w nieskonczonosc.
  env.ctx.waitUntil(analyzeCase(sprawa, env));

  return json({ ok: true, sprawa, kod: "zlecone" });
}

function json(o: unknown, status = 200): Response {
  return new Response(JSON.stringify(o), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
