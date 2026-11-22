// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { permanentRedirect } from "next/navigation";

// Wejście skrócone do wyszukiwarki bazy (postać pełna nazwy). Wyszukiwarka mieszka pod
// /przepisy/szukaj i ma być jedna — drugi egzemplarz rozjechałby się z nią
// przy pierwszej zmianie. Fraza z adresu idzie dalej.
export const dynamic = "force-dynamic";

export default async function Skrot({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const fraza = (q || "").slice(0, 300).trim();
  permanentRedirect(fraza ? `/przepisy/szukaj?q=${encodeURIComponent(fraza)}` : "/przepisy/szukaj");
}
