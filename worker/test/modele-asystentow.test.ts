import { afterEach, describe, expect, it, vi } from "vitest";
import type { Env } from "../src/index";
import { handleCzat, handleOmowienieLex } from "../src/routes/lex-omowienie";

// Decyzja właściciela z 09.10.2026: omówienia wyszukiwarki LEX na Sonnet 5.5, Haiku 5.5 tylko czat.
afterEach(() => vi.unstubAllGlobals());

const env = { WORKER_SECRET: "sekret", ANTHROPIC_API_KEY: "klucz-testowy" } as unknown as Env;

function przechwyc() {
  const zadania: Array<Record<string, unknown>> = [];
  vi.stubGlobal("fetch", vi.fn(async (_adres: string, opcje: RequestInit) => {
    const cialo = JSON.parse(String(opcje.body));
    zadania.push(cialo);
    return new Response(JSON.stringify({
      content: [{ type: "text", text: "Odpowiedź." }],
      usage: { input_tokens: 10, output_tokens: 5 },
      stop_reason: "end_turn",
      model: cialo.model,
    }), { status: 200 });
  }));
  return zadania;
}

function zadanie(sciezka: string, dane: unknown): Request {
  return new Request(`https://worker.test${sciezka}`, {
    method: "POST",
    headers: { "X-Worker-Secret": "sekret", "Content-Type": "application/json" },
    body: JSON.stringify(dane),
  });
}

describe("modele asystentów", () => {
  it("omówienie trafień wyszukiwarki LEX idzie na Sonnet 5.5 bez myślenia poza narzędziami", async () => {
    const zadania = przechwyc();
    const odp = await handleOmowienieLex(zadanie("/internal/lex-omowienie", {
      zapytanie: "przedawnienie roszczeń",
      trafienia: [{ typ: "przepis", etykieta: "art. 118 KC", migawka: "termin przedawnienia" }],
    }), env);
    expect(odp.status).toBe(200);
    expect(zadania).toHaveLength(1);
    expect(zadania[0].model).toBe("claude-sonnet-5-5");
    expect(zadania[0].thinking).toEqual({ type: "between_tools" });
  });

  it("pływający asystent czatu zostaje na Haiku 5.5", async () => {
    const zadania = przechwyc();
    const odp = await handleCzat(zadanie("/internal/czat", { pytanie: "Ile kosztuje analiza?" }), env);
    expect(odp.status).toBe(200);
    expect(zadania[0].model).toBe("claude-haiku-5-5");
    expect(zadania[0].thinking).toBeUndefined();
  });
});
