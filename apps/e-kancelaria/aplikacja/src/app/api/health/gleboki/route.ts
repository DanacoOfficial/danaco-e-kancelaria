// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Głęboki health dla monitorów (TECH-11, TECH-12, BACK-15): 200 tylko wtedy, gdy działają Worker z bazą D1,
 * proxy analiz, engine analiz i generator PDF; inaczej 503 z listą zależności. Bez pamięci podręcznej
 * (Cloudflare i Next) i bez danych kont: z każdej zależności wraca tylko ok, opis i czas.
 */
interface Dependency {
  ok: boolean;
  opis: string;
  czas_ms: number;
}

type Check = (body: Record<string, unknown>) => string;

const LIMIT_MS = 3000;

const workerUrl = () => process.env.WORKER_URL || "https://api.e-kancelaria.app";
const proxyUrl = () => process.env.PROXY_URL || "http://127.0.0.1:3100";
const analysisUrl = () => process.env.ENGINE_URL || "http://127.0.0.1:8792";
const generatorUrl = () => process.env.GENERATOR_PDF_URL || "http://127.0.0.1:3500";

const checks: Record<string, [() => string, Check]> = {
  worker: [() => `${workerUrl()}/health`, (b) => (b.status === "ok" && b.db === true ? "" : "baza D1 niedostępna")],
  proxy: [() => `${proxyUrl()}/stan`, (b) => (b.ok === true ? "" : "stan niepoprawny")],
  engine: [() => `${analysisUrl()}/stan`, (b) => (b.ok !== true ? "stan niepoprawny" : b.plugin ? "" : "brak plugin")],
  "generator-pdf": [() => `${generatorUrl()}/stan`, (b) => (b.ok === true && b.sekret_ustawiony ? "" : "stan niepoprawny")],
};

async function probe(url: string, check: Check): Promise<Dependency> {
  const start = Date.now();
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(LIMIT_MS) });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const problem = res.ok ? check(body) : `HTTP ${res.status}`;
    return { ok: !problem, opis: problem || "ok", czas_ms: Date.now() - start };
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    const opis = name === "TimeoutError" || name === "AbortError" ? `brak odpowiedzi w ${LIMIT_MS} ms` : "brak połączenia";
    return { ok: false, opis, czas_ms: Date.now() - start };
  }
}

export async function GET() {
  const names = Object.keys(checks);
  const results = await Promise.all(names.map((n) => probe(checks[n][0](), checks[n][1])));
  const zaleznosci = Object.fromEntries(names.map((n, i) => [n, results[i]]));
  const ok = results.every((r) => r.ok);
  return NextResponse.json(
    { status: ok ? "ok" : "blad", timestamp: new Date().toISOString(), zaleznosci },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store, max-age=0", "CDN-Cache-Control": "no-store" } },
  );
}
