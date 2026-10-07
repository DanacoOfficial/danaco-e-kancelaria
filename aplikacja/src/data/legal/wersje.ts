// Daty „Obowiązuje od” dokumentów akceptowanych przy zamówieniu (md/*.md).
// Zgodność pilnuje test wersje.test.ts; zmiana dokumentu wymaga zmiany daty tutaj.
export const WERSJE_DOKUMENTOW = {
  regulamin: "2026-10-09",
  owu: "2026-10-09",
  rodo: "2026-10-08",
  odstapienie: "2026-10-08",
  prywatnosc: "2026-10-08",
} as const;

export const PLIKI_DOKUMENTOW: Record<keyof typeof WERSJE_DOKUMENTOW, string> = {
  regulamin: "regulamin.md",
  owu: "owu.md",
  rodo: "rodo.md",
  odstapienie: "odstapienie.md",
  prywatnosc: "prywatnosc.md",
};
