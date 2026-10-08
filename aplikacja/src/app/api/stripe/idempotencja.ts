import { createHash } from "node:crypto";

/** Klucz z parametrów sesji i dnia UTC: to samo żądanie tego dnia dostaje tę samą sesję Stripe (PŁ-01). */
export function kluczIdempotencji(rodzaj: "sprawa" | "produkt", parametry: URLSearchParams, teraz = Date.now()): string {
  const dzien = new Date(teraz).toISOString().slice(0, 10);
  const skrot = createHash("sha256").update(`${dzien}\n${parametry.toString()}`).digest("hex").slice(0, 48);
  return `ek-${rodzaj}-${skrot}`;
}
