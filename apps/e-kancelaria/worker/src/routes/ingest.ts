// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Ingestion endpoint — seed bazy prawnej do Vectorize.
 *
 * Wywoływany ręcznie (lub z cron workera) do:
 * 1. Ingestion artykułów ustaw (SEED_USTAWY) do Vectorize
 * 2. Update tabeli legal_sources z metadanymi + checksumami
 * 3. Update meta.legal_data_updated_at
 *
 * Bezpieczeństwo: wymaga WORKER_SECRET — nie publiczny endpoint.
 */

import { Env } from "../index";
import { sekretZgodny } from "../lib/auth";
import { SEED_USTAWY, SEED_METADATA, type UstawaArticle } from "../data/seed-ustawy";
import { blad as bladDziennika } from "../lib/dziennik";
import { zapiszDateBazyPrawnej } from "./cron-update";

interface IngestResult {
  inserted: number;
  skipped: number;
  updated: number;
  errors: number;
  stateDate: string;
}

export async function handleIngest(request: Request, env: Env): Promise<Response> {
  // Autoryzacja
  if (!(await sekretZgodny(request, env.WORKER_SECRET))) {
    return new Response(JSON.stringify({ error: "Nieautoryzowany" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const url = new URL(request.url);
  const mode = url.searchParams.get("mode") || "seed"; // 'seed' | 'check'

  try {
    if (mode === "check") {
      // Tylko sprawdź ile wpisów jest w bazie
      const count = await env.DB.prepare(
        "SELECT COUNT(*) as c FROM legal_sources WHERE type = 'ustawa'"
      ).first();
      const meta = await env.DB.prepare(
        "SELECT value FROM meta WHERE key = 'legal_data_updated_at'"
      ).first();
      return json({
        mode: "check",
        ustawyCount: Number(count?.c || 0),
        lastUpdate: meta?.value ?? null,
        stateDate: SEED_METADATA.stateDate,
      });
    }

    // Tryb seed — pełny ingestion
    const result: IngestResult = {
      inserted: 0,
      skipped: 0,
      updated: 0,
      errors: 0,
      stateDate: SEED_METADATA.stateDate,
    };

    for (const article of SEED_USTAWY) {
      try {
        const ingested = await ingestArticle(article, env);
        if (ingested === "inserted") result.inserted++;
        else if (ingested === "updated") result.updated++;
        else result.skipped++;
      } catch (err) {
        await bladDziennika(env, "ingest_artykul", err, { kodeks: article.kodeks, artykul: String(article.artykul) });
        result.errors++;
      }
    }

    // Update meta.legal_data_updated_at (updated_at zmienia się tylko razem z datą stanu)
    await zapiszDateBazyPrawnej(env, SEED_METADATA.stateDate);

    return json({
      mode: "seed",
      ...result,
      total: SEED_USTAWY.length,
    });
  } catch (err) {
    await bladDziennika(env, "ingest", err);
    return json({ error: "Błąd ingestion", detail: String(err) }, 500);
  }
}

/**
 * Ingest pojedynczego artykułu:
 * 1. Oblicz checksum (SHA-256 z treści)
 * 2. Sprawdź czy już jest w legal_sources — jeśli checksum się zgadza, skip
 * 3. Jeśli nie ma lub zmieniony — embed przez bge-m3, upsert do Vectorize, insert/update w D1
 */
async function ingestArticle(
  article: UstawaArticle,
  env: Env,
): Promise<"inserted" | "updated" | "skipped"> {
  const identifier = `${article.kodeks} ${article.artykul}`;
  const checksum = await sha256(article.text);

  // Sprawdź poprzednią wersję
  const existing = await env.DB.prepare(
    "SELECT checksum, vector_id FROM legal_sources WHERE identifier = ? AND type = 'ustawa'"
  ).bind(identifier).first<{ checksum: string; vector_id: string }>();

  if (existing && existing.checksum === checksum) {
    return "skipped"; // bez zmian
  }

  // Embed przez bge-m3 (multilingual, obsługuje polski)
  const embedText = `${identifier}: ${article.title || ""} ${article.text} ${article.keywords.join(" ")}`;
  const embeddingResponse = await env.AI.run("@cf/baai/bge-m3", {
    text: embedText,
  });
  const embedding = (embeddingResponse as { data: number[][] }).data[0];
  if (!embedding) throw new Error(`Brak embeddingu dla ${identifier}`);

  // Upsert do Vectorize
  const vectorId = existing?.vector_id || `ust_${article.kodeks}_${article.artykul.replace(/[^a-zA-Z0-9]/g, "_")}`;
  await env.VECTORIZE.upsert([
    {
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
    },
  ]);

  // Update legal_sources
  const now = Date.now();
  if (existing) {
    await env.DB.prepare(
      `UPDATE legal_sources SET checksum = ?, ingested_at = ?, vector_id = ? WHERE identifier = ?`
    ).bind(checksum, now, vectorId, identifier).run();
    return "updated";
  } else {
    await env.DB.prepare(
      `INSERT INTO legal_sources (id, type, identifier, title, checksum, vector_id, ingested_at)
       VALUES (?, 'ustawa', ?, ?, ?, ?, ?)`
    ).bind(
      crypto.randomUUID(),
      identifier,
      article.title || "",
      checksum,
      vectorId,
      now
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

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
