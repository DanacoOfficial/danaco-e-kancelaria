/**
 * Claude API client for Cloudflare Worker.
 *
 * Używa fetch (nie SDK) bo @anthropic-ai/sdk wymaga Node APIs które nie działają
 * w Workers Edge runtime.
 *
 * Prompt caching:
 * - System prompt (zasady analizy prawnej) — cache_control: ephemeral (5 min)
 * - RAG context (orzecznictwo + ustawy) — cache_control: ephemeral
 * - User input (konkretna sprawa) — bez cache
 *
 * Modele:
 * - claude-opus-5 — wszystkie analizy spraw, wysilek medium
 * - claude-haiku-4-5 — wylacznie omowienie trafien w wyszukiwarce Danaco LEX
 *
 * Opus 5 odrzuca temperature, top_p i top_k bledem 400, dlatego zadanie
 * ich nie wysyla. Glebokosc rozumowania ustawia output_config.effort.
 * Mysli domyslnie — bloki thinking sa pomijane przy skladaniu tekstu.
 */

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

export type ClaudeModel = "opus" | "sonnet" | "haiku";

const MODEL_MAP: Record<ClaudeModel, string> = {
  opus: "claude-opus-5",
  sonnet: "claude-sonnet-5",
  // Haiku sluzy wylacznie wyszukiwarce Danaco LEX — krotkie omowienie trafien,
  // ktore ma pojawic sie od razu po wynikach. Analiz nie dotyka.
  haiku: "claude-haiku-4-5",
};

// Zgodnie z ustawieniem silnika CLI: analizy licza na opusie, sonnet
// sluzy wylacznie na wypadek jego niedostepnosci.
const WYSILEK = "medium";

// 30 minut na odpowiedz. Opus 5 mysli przed odpowiedzia, wiec wczesniejsze
// 90 sekund przerywalo wywolanie po oplaceniu wygenerowanych tokenow.
const LIMIT_CZASU_MS = 1_800_000;

// Limit tokenow wyjscia. Dotyczy wylacznie odpowiedzi modelu — wejscie
// idzie osobno, oknem kontekstu. Sufit Opusa 5 to 128 000, przyjeta
// wartosc robocza jest nizsza i wystarcza na pismo z uzasadnieniem.
export const LIMIT_ODPOWIEDZI = 50_000;

export interface ContentBlock {
  type: "text";
  text: string;
  cache_control?: { type: "ephemeral" };
}

export interface Message {
  role: "user" | "assistant";
  content: string | ContentBlock[];
}

export interface ClaudeRequestInput {
  model: ClaudeModel;
  systemPrompt: string;
  ragContext?: string;
  userPrompt: string;
  maxTokens?: number;
}

export interface ClaudeResponse {
  content: string;
  usage: {
    input_tokens: number;
    output_tokens: number;
    cache_creation_input_tokens?: number;
    cache_read_input_tokens?: number;
  };
  stop_reason: string | null;
  model: string;
}

/**
 * Wywołanie Claude API z prompt cachingiem.
 *
 * System prompt i RAG context są oznaczone cache_control: ephemeral — cache
 * trwa 5 minut, ale przy kolejnych wywołaniach w tym oknie płacimy tylko
 * $0.50/M input tokenów zamiast $5/M (90% rabat).
 */
export async function callClaude(
  apiKey: string,
  input: ClaudeRequestInput,
): Promise<ClaudeResponse> {
  const {
    model,
    systemPrompt,
    ragContext,
    userPrompt,
    maxTokens = 2500,
  } = input;

  // System prompt jako content blocks z cache_control
  const systemBlocks: ContentBlock[] = [
    {
      type: "text",
      text: systemPrompt,
      cache_control: { type: "ephemeral" },
    },
  ];

  // User message — RAG context (cached) + actual user prompt (not cached)
  const userContent: ContentBlock[] = [];
  if (ragContext && ragContext.length > 0) {
    userContent.push({
      type: "text",
      text: ragContext,
      cache_control: { type: "ephemeral" },
    });
  }
  userContent.push({
    type: "text",
    text: userPrompt,
  });

  // Haiku 4.5 nie przyjmuje output_config.effort — zadanie z tym polem konczy
  // sie bledem. Wysilek dotyczy wylacznie modeli, ktore go obsluguja.
  const body = {
    model: MODEL_MAP[model],
    max_tokens: maxTokens,
    ...(model === "haiku" ? {} : { output_config: { effort: WYSILEK } }),
    system: systemBlocks,
    messages: [
      {
        role: "user",
        content: userContent,
      },
    ],
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LIMIT_CZASU_MS);

  try {
    const res = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Claude API ${res.status}: ${errorText.slice(0, 500)}`);
    }

    const data = (await res.json()) as {
      content: Array<{ type: string; text?: string }>;
      usage: ClaudeResponse["usage"];
      stop_reason: string | null;
      model: string;
    };

    // Wyciągnij tekst z content blocks
    const textContent = data.content
      .filter((b) => b.type === "text")
      .map((b) => b.text || "")
      .join("");

    return {
      content: textContent,
      usage: data.usage,
      stop_reason: data.stop_reason,
      model: data.model,
    };
  } catch (err) {
    clearTimeout(timeout);
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Claude API timeout — brak odpowiedzi w 90s");
    }
    throw err;
  }
}

/**
 * Parsuje structured output z Claude — oczekuje JSON w bloku ```json ... ```
 * lub plain JSON, lub XML-tagged sections.
 */
export function parseClaudeOutput<T = unknown>(content: string): T | null {
  if (!content) return null;

  // Próba 1: JSON w code fence
  const fenceMatch = content.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (fenceMatch) {
    try {
      return JSON.parse(fenceMatch[1]) as T;
    } catch { /* fall through */ }
  }

  // Próba 2: direct JSON (cały output to JSON)
  const trimmed = content.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      return JSON.parse(trimmed) as T;
    } catch { /* fall through */ }
  }

  // Próba 3: wyciągnij pierwszy JSON z tekstu
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]) as T;
    } catch { /* fall through */ }
  }

  return null;
}

/**
 * Oblicza koszt wywołania (w USD) na podstawie usage.
 * Stawki:
 * - Opus 5: $5/M input, $25/M output, cache write $6.25/M, cache read $0.50/M
 * - Sonnet 5: $2/M input, $10/M output, cache write $2.50/M, cache read $0.20/M
 * - Haiku 4.5: $1/M input, $5/M output, cache write $1.25/M, cache read $0.10/M
 */
export function estimateCost(model: ClaudeModel, usage: ClaudeResponse["usage"]): number {
  const rates = model === "opus"
    ? { input: 5, output: 25, cacheWrite: 6.25, cacheRead: 0.50 }
    : model === "haiku"
    ? { input: 1, output: 5, cacheWrite: 1.25, cacheRead: 0.10 }
    : { input: 2, output: 10, cacheWrite: 2.50, cacheRead: 0.20 };

  const regularInput = usage.input_tokens;
  const cacheWrite = usage.cache_creation_input_tokens ?? 0;
  const cacheRead = usage.cache_read_input_tokens ?? 0;
  const output = usage.output_tokens;

  const cost =
    (regularInput / 1_000_000) * rates.input +
    (cacheWrite / 1_000_000) * rates.cacheWrite +
    (cacheRead / 1_000_000) * rates.cacheRead +
    (output / 1_000_000) * rates.output;

  return cost;
}
