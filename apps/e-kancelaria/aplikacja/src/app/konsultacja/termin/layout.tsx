// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";

// Umówienie terminu konsultacji opłaconej sprawy — prywatne, poza indeksem.
export const metadata: Metadata = {
  title: "Termin konsultacji eksperckiej",
  robots: { index: false, follow: false },
  alternates: { canonical: undefined },
};

export default function TerminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
