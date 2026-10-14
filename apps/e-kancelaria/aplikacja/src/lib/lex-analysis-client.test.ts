import { afterEach, describe, expect, it, vi } from "vitest";

describe("wywolajEngine", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("wybiera w engine 8793 zestaw agenta e-kancelarii", async () => {
    vi.stubEnv("LEX_ENGINE_SECRET", "sekret-testowy");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true, wynik: { odpowiedz: [] } }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { wywolajEngine } = await import("./lex-analysis-client");

    await wywolajEngine({ pytanie: "Przedawnienie roszczeń z umowy o dzieło" });

    const [adres, opcje] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(adres).toMatch(/\/szukaj$/);
    expect(JSON.parse(String(opcje.body)).agent).toBe("e-kancelaria");
  });
});
