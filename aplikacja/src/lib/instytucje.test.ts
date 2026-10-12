import { afterEach, describe, expect, it, vi } from "vitest";
import { LIMIT_INSTYTUCJI_MS, slownikiRepozytorium, stanRepozytorium, sprawdzWlasciwosc } from "./instytucje";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("budżet czasu klienta lex-instytucje-proxy", () => {
  it("obejmuje czekanie w bramce proxy (5 s) i limit API (8 s)", () => {
    expect(LIMIT_INSTYTUCJI_MS).toBeGreaterThan((5 + 8) * 1000);
  });

  it("każda czynność, także słowniki i stan, czeka na proxy co najmniej tyle, ile proxy może pracować", async () => {
    const limity: number[] = [];
    const prawdziwy = AbortSignal.timeout.bind(AbortSignal);
    vi.spyOn(AbortSignal, "timeout").mockImplementation((ms: number) => {
      limity.push(ms);
      return prawdziwy(ms);
    });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: true, dane: {} }), { status: 200 })));
    await slownikiRepozytorium();
    await stanRepozytorium();
    await sprawdzWlasciwosc("Lublin");
    expect(limity).toHaveLength(3);
    for (const ms of limity) expect(ms).toBeGreaterThan(13_000);
  });
});
