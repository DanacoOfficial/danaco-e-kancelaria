import type { Metadata } from "next";

// Adresy wynikow sa prywatne. Bez wlasnego ukladu trasa dziedziczyla metadane
// korzenia — tytul strony glownej, kanoniczny na korzen i robots: index.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  alternates: { canonical: undefined },
};

export default function WynikLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
