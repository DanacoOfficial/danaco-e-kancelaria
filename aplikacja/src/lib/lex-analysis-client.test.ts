import { afterEach, describe, expect, it, vi } from "vitest";

describe("wywolajSilnik", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("wybiera w silniku 8793 zestaw agenta e-kancelarii", async () => {
    vi.stubEnv("LEX_SILNIK_SEKRET", "sekret-testowy");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true, wynik: { odpowiedz: [] } }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { wywolajSilnik } = await import("./lex-analysis-client");

    await wywolajSilnik({ pytanie: "Przedawnienie roszczeń z umowy o dzieło" });

    const [adres, opcje] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(adres).toMatch(/\/szukaj$/);
    expect(JSON.parse(String(opcje.body)).agent).toBe("e-kancelaria");
  });
});
