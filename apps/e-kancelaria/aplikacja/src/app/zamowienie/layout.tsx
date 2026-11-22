// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";

// Strona zamówienia produktu jest prywatna (token w adresie) — poza indeksem.
export const metadata: Metadata = {
  title: "Zamówienie",
  robots: { index: false, follow: false },
  alternates: { canonical: undefined },
};

export default function ZamowienieLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
