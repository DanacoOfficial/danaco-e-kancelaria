// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";

// Repozytorium czyta bazę na żywo i stoi poza listą indeksacji: nie ma go
// w sitemapie i nie wchodzi do wyszukiwarek. Strefa przepisów wpuszczona
// do Google to osobna, jawna lista w `src/data/przepisy.ts` — ta zostaje
// nietknięta, a repozytorium działa obok niej, dla zalogowanych.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function UkladRepozytorium({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
