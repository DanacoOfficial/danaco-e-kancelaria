// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Klient Claude API przez fetch (SDK wymaga API Node). Opus 5 dla analiz, Sonnet dla omówień wyszukiwarki, Haiku dla czatu;
// Opus 5 odrzuca temperature/top_p/top_k, głębię ustawia output_config.effort.

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

export type ClaudeModel = "opus" | "sonnet" | "haiku";

const MODEL_MAP: Record<ClaudeModel, string> = {
  opus: "claude-opus-5-5",
  sonnet: "claude-sonnet-5-5",
  haiku: "claude-haiku-5-5", // wyłącznie pływający asystent czatu
};

const WYSILEK = "medium";

// Opus 5 myśli przed odpowiedzią: krótszy limit przerywał opłacone już wywołanie.
const LIMIT_CZASU_MS = 1_800_000;

// Limit tokenów wyjścia (sufit Opusa 5: 128 000); wystarcza na pismo z uzasadnieniem.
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
  /** Sonnet 5.5: myślenie tylko między narzędziami, cały limit tokenów na odpowiedź. */
  bezMyslenia?: boolean;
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

/** Wywołanie Claude API; prompt systemowy i kontekst RAG z cache_control: ephemeral. */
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
    bezMyslenia = false,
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

  // Czat na Haiku idzie bez output_config.effort.
  const body = {
    model: MODEL_MAP[model],
    max_tokens: maxTokens,
    ...(model === "haiku" ? {} : { output_config: { effort: WYSILEK } }),
    ...(bezMyslenia && model === "sonnet" ? { thinking: { type: "between_tools" } } : {}),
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
      throw new Error(`Claude API timeout — brak odpowiedzi w ${LIMIT_CZASU_MS / 60_000} min`);
    }
    throw err;
  }
}

/** JSON z odpowiedzi: blok ```json```, cała odpowiedź albo pierwszy obiekt w tekście. */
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

/** Koszt wywołania w USD (stawki za milion tokenów). */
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
