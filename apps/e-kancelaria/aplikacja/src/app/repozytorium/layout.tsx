import type { Metadata } from "next";

// Repozytorium czyta bazę na żywo i stoi poza bramką indeksacji: nie ma go
// w sitemapie i nie wchodzi do wyszukiwarek. Strefa przepisów wpuszczona
// do Google to osobna, jawna lista w `src/data/przepisy.ts` — ta zostaje
// nietknięta, a repozytorium działa obok niej, dla zalogowanych.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function UkladRepozytorium({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
