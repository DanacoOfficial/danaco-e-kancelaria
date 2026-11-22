// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

let answers: Record<string, () => Response | Promise<Response>>;
const healthy: Record<string, () => Response> = {
  "https://worker.test/health": () => Response.json({ status: "ok", db: true }),
  "http://proxy.test/stan": () => Response.json({ ok: true }),
  "http://engine.test/stan": () => Response.json({ ok: true, plugin: "/x", profil: "konto@example.pl" }),
  "http://pdf.test/stan": () => Response.json({ ok: true, sekret_ustawiony: true }),
};

beforeEach(() => {
  answers = { ...healthy };
  vi.stubEnv("WORKER_URL", "https://worker.test");
  vi.stubEnv("PROXY_URL", "http://proxy.test");
  vi.stubEnv("ENGINE_URL", "http://engine.test");
  vi.stubEnv("GENERATOR_PDF_URL", "http://pdf.test");
  vi.stubGlobal("fetch", vi.fn(async (url: string) => answers[url]()));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("GET /api/health/gleboki", () => {
  it("200 i status ok, gdy wszystkie zależności działają; bez pamięci podręcznej i bez danych kont", async () => {
    const res = await GET();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.status).toBe("ok");
    expect(Object.keys(body.zaleznosci)).toEqual(["worker", "proxy", "engine", "generator-pdf"]);
    expect(res.headers.get("Cache-Control")).toContain("no-store");
    expect(JSON.stringify(body)).not.toContain("konto@example.pl");
  });

  it("503 z listą zależności, gdy engine zwraca błąd, a Worker nie ma bazy", async () => {
    answers["http://engine.test/stan"] = () => new Response("{}", { status: 503 });
    answers["https://worker.test/health"] = () => Response.json({ status: "ok", db: false });
    const res = await GET();
    const body = await res.json();
    expect(res.status).toBe(503);
    expect(body.status).toBe("blad");
    expect(body.zaleznosci.engine).toMatchObject({ ok: false, opis: "HTTP 503" });
    expect(body.zaleznosci.worker).toMatchObject({ ok: false, opis: "baza D1 niedostępna" });
    expect(body.zaleznosci.proxy.ok).toBe(true);
  });

  it("brak połączenia z generatorem PDF to błąd zależności, nie wyjątek trasy", async () => {
    answers["http://pdf.test/stan"] = () => { throw new TypeError("fetch failed"); };
    const res = await GET();
    expect(res.status).toBe(503);
    expect((await res.json()).zaleznosci["generator-pdf"]).toMatchObject({ ok: false, opis: "brak połączenia" });
  });

  it("engine bez plugin Danaco Core CRS to błąd", async () => {
    answers["http://engine.test/stan"] = () => Response.json({ ok: true, plugin: null });
    const body = await (await GET()).json();
    expect(body.zaleznosci.engine).toMatchObject({ ok: false, opis: "brak plugin" });
  });
});
