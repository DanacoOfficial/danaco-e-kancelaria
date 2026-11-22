// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest } from "next/server";
import { przygotujPoDostepie } from "@/lib/trasa-dokumentu";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Przygotowanie PDF raportu i pisma po zakończeniu analizy (strona wyniku i Worker przed
// wysłaniem wiadomości). Idempotentne: gotowe pliki zostają w pamięci podręcznej.
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  return przygotujPoDostepie(req, p.get("id"), p.get("token"));
}
