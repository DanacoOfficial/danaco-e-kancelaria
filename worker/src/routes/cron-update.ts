/**
 * Cron handler — cotygodniowy re-seed bazy RAG (ustawy i orzecznictwo w Vectorize).
 *
 * Wywoływany przez Cloudflare Cron Trigger (wrangler.toml):
 *   crons = ["0 3 * * 1"]  # w Cloudflare dzień tygodnia 1 to NIEDZIELA: niedziela 03:00 UTC
 *
 * Baza RAG to zamrożony seed (src/data), używany wyłącznie przez ścieżkę API Anthropic.
 * W trybie "wylacznie" analiza bierze prawo z pełnej bazy LEX przez wtyczkę silnika,
 * a ścieżka API jest nieaktywna — re-seed nie ma wtedy odbiorcy, więc jest pomijany,
 * a meta.legal_data_updated_at nie udaje świeżości, której seed nie ma.
 *
 * Zadania (tryby inne niż "wylacznie"):
 * 1. Re-seed ustaw (idempotentne — jeśli checksum bez zmian, pomija)
 * 2. Re-seed orzecznictwa
 * 3. Update meta.legal_data_updated_at (updated_at tylko przy zmianie daty stanu)
 *
 * Source orzecznictwa:
 * - https://orzeczenia.ms.gov.pl — publiczny portal, brak oficjalnego API
 *   ale strony kategorii mają URL w formacie: /content/$$search$$/SA+SO+SN
 *   W MVP — tylko seed znanych sygnatur (top-100 pod popularne tematy).
 */

import { Env } from "../index";
import { SEED_USTAWY, SEED_METADATA, type UstawaArticle } from "../data/seed-ustawy";
import { SEED_ORZECZENIA, type Orzeczenie } from "../data/seed-orzeczenia";
import { trybSilnika } from "../lib/silnik-cli";

/**
 * Data stanu bazy prawnej w meta. updated_at to chwila ZMIANY daty stanu, nie chwila
 * ostatniego przebiegu: dotąd każdy tygodniowy przebieg odświeżał go mimo braku zmian
 * i wyglądało to jak świeżość bazy (04.10.2026 przy stanie z 17.04.2026).
 */
export async function zapiszDateBazyPrawnej(env: Env, stateDate: string, now = Date.now()): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO meta (key, value, updated_at) VALUES ('legal_data_updated_at', ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
     WHERE meta.value != excluded.value`
  ).bind(stateDate, now).run();
}

export async function runScheduledUpdate(env: Env): Promise<{ ok: boolean; summary: string }> {
  const logs: string[] = [];
  const now = Date.now();

  if (trybSilnika(env) === "wylacznie") {
    const summary = "Re-seed bazy RAG pominięty: tryb wylacznie czerpie prawo z bazy LEX przez wtyczkę silnika";
    console.log("Cron update:", summary);
    return { ok: true, summary };
  }

  try {
    // 1. Re-seed ustaw
    let ustawyNew = 0;
    let ustawyUpdated = 0;
    for (const article of SEED_USTAWY) {
      const result = await upsertUstawa(article, env);
      if (result === "inserted") ustawyNew++;
      else if (result === "updated") ustawyUpdated++;
    }
    logs.push(`Ustawy: ${ustawyNew} nowych, ${ustawyUpdated} zaktualizowanych, ${SEED_USTAWY.length - ustawyNew - ustawyUpdated} bez zmian`);

    // 2. Re-seed orzecznictwa
    let orzNew = 0;
    let orzUpdated = 0;
    for (const orz of SEED_ORZECZENIA) {
      const result = await upsertOrzeczenie(orz, env);
      if (result === "inserted") orzNew++;
      else if (result === "updated") orzUpdated++;
    }
    logs.push(`Orzecznictwo: ${orzNew} nowych, ${orzUpdated} zaktualizowanych, ${SEED_ORZECZENIA.length - orzNew - orzUpdated} bez zmian`);

    // 3. TODO: Future — fetch live z portali publicznych
    // Obecnie brak oficjalnego API dla orzeczenia.ms.gov.pl.
    // Roadmapa:
    // - Scraping w osobnym Worker (poza timeout 30s)
    // - Integracja z LEX API (komercyjna)
    // - Lub: ręczny update seed-orzeczenia.ts co miesiąc

    // 4. Update meta.legal_data_updated_at
    const stateDate = SEED_METADATA.stateDate;
    await zapiszDateBazyPrawnej(env, stateDate, now);
    logs.push(`Meta legal_data_updated_at = ${stateDate}`);

    const summary = logs.join("; ");
    console.log("Cron update OK:", summary);
    return { ok: true, summary };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("Cron update FAILED:", msg);
    logs.push(`BŁĄD: ${msg}`);
    return { ok: false, summary: logs.join("; ") };
  }
}

async function upsertUstawa(
  article: UstawaArticle,
  env: Env,
): Promise<"inserted" | "updated" | "skipped"> {
  const identifier = `${article.kodeks} ${article.artykul}`;
  const checksum = await sha256(article.text);

  const existing = await env.DB.prepare(
    "SELECT checksum, vector_id FROM legal_sources WHERE identifier = ? AND type = 'ustawa'"
  ).bind(identifier).first<{ checksum: string; vector_id: string }>();

  if (existing && existing.checksum === checksum) return "skipped";

  const embedText = `${identifier}: ${article.title || ""} ${article.text} ${article.keywords.join(" ")}`;
  const embeddingResponse = await env.AI.run("@cf/baai/bge-m3", { text: embedText });
  const embedding = (embeddingResponse as { data: number[][] }).data[0];
  if (!embedding) throw new Error(`Embedding failed for ${identifier}`);

  const vectorId = existing?.vector_id || `ust_${article.kodeks}_${article.artykul.replace(/[^a-zA-Z0-9]/g, "_")}`;
  await env.VECTORIZE.upsert([{
    id: vectorId,
    values: embedding,
    metadata: {
      type: "ustawa",
      kodeks: article.kodeks,
      artykul: article.artykul,
      title: article.title || "",
      text: article.text,
      keywords: article.keywords.join(", "),
    },
  }]);

  const now = Date.now();
  if (existing) {
    await env.DB.prepare(
      "UPDATE legal_sources SET checksum = ?, ingested_at = ?, vector_id = ? WHERE identifier = ? AND type = 'ustawa'"
    ).bind(checksum, now, vectorId, identifier).run();
    return "updated";
  } else {
    await env.DB.prepare(
      "INSERT INTO legal_sources (id, type, identifier, title, checksum, vector_id, ingested_at) VALUES (?, 'ustawa', ?, ?, ?, ?, ?)"
    ).bind(crypto.randomUUID(), identifier, article.title || "", checksum, vectorId, now).run();
    return "inserted";
  }
}

async function upsertOrzeczenie(
  orz: Orzeczenie,
  env: Env,
): Promise<"inserted" | "updated" | "skipped"> {
  const identifier = orz.signature;
  const checksum = await sha256(orz.thesis);

  const existing = await env.DB.prepare(
    "SELECT checksum, vector_id FROM legal_sources WHERE identifier = ? AND type = 'orzeczenie'"
  ).bind(identifier).first<{ checksum: string; vector_id: string }>();

  if (existing && existing.checksum === checksum) return "skipped";

  const embedText = `${identifier} ${orz.court} ${orz.thesis} ${orz.keywords.join(" ")}`;
  const embeddingResponse = await env.AI.run("@cf/baai/bge-m3", { text: embedText });
  const embedding = (embeddingResponse as { data: number[][] }).data[0];
  if (!embedding) throw new Error(`Embedding failed for ${identifier}`);

  const vectorId = existing?.vector_id || `orz_${orz.signature.replace(/[^a-zA-Z0-9]/g, "_")}`;
  await env.VECTORIZE.upsert([{
    id: vectorId,
    values: embedding,
    metadata: {
      type: "orzeczenie",
      signature: orz.signature,
      court: orz.court,
      date: orz.date,
      thesis: orz.thesis,
      keywords: orz.keywords.join(", "),
    },
  }]);

  const now = Date.now();
  if (existing) {
    await env.DB.prepare(
      "UPDATE legal_sources SET checksum = ?, ingested_at = ?, vector_id = ? WHERE identifier = ? AND type = 'orzeczenie'"
    ).bind(checksum, now, vectorId, identifier).run();
    return "updated";
  } else {
    await env.DB.prepare(
      "INSERT INTO legal_sources (id, type, identifier, title, source_url, date, checksum, vector_id, ingested_at) VALUES (?, 'orzeczenie', ?, ?, ?, ?, ?, ?, ?)"
    ).bind(
      crypto.randomUUID(),
      identifier,
      orz.thesis.slice(0, 200),
      orz.sourceUrl || null,
      orz.date,
      checksum,
      vectorId,
      now,
    ).run();
    return "inserted";
  }
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
