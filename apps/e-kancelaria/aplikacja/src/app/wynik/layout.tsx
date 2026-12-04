// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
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
