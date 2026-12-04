// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { permanentRedirect } from "next/navigation";

// Rozmowa z asystentem wyszukiwarki jest częścią samej wyszukiwarki: okno
// rozmowy stoi nad wynikami pod /przepisy/szukaj. Osobny adres prowadzi więc
// tam, a nie do drugiego okna rozmowy obok tamtego.
export const dynamic = "force-dynamic";

export default async function WejscieDoRozmowy({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const fraza = (q || "").slice(0, 300).trim();
  permanentRedirect(fraza ? `/przepisy/szukaj?q=${encodeURIComponent(fraza)}` : "/przepisy/szukaj");
}
