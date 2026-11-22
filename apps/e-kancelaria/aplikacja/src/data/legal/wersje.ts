// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Daty „Obowiązuje od” dokumentów akceptowanych przy zamówieniu (md/*.md).
// Zgodność pilnuje test wersje.test.ts; zmiana dokumentu wymaga zmiany daty tutaj.
export const WERSJE_DOKUMENTOW = {
  regulamin: "2026-10-23",
  owu: "2026-10-23",
  rodo: "2026-10-08",
  odstapienie: "2026-10-08",
  prywatnosc: "2026-10-23",
} as const;

export const PLIKI_DOKUMENTOW: Record<keyof typeof WERSJE_DOKUMENTOW, string> = {
  regulamin: "regulamin.md",
  owu: "owu.md",
  rodo: "rodo.md",
  odstapienie: "odstapienie.md",
  prywatnosc: "prywatnosc.md",
};
