// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Potwierdzenie zapisu na listę LexArena",
  robots: { index: false, follow: false },
};

export default function UkladPotwierdzenia({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
