// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";
import { wydajDokument } from "@/lib/trasa-dokumentu";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Raport analizy w PDF. GET służy odsyłaczom (strona wyniku, wiadomość „wynik gotowy”),
// POST — dotychczasowym wywołaniom z przeglądarki.
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  return wydajDokument(req, "raport", p.get("id"), p.get("token"));
}

export async function POST(req: NextRequest) {
  let dane: { id?: unknown; token?: unknown };
  try {
    dane = await req.json();
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe dane" }, { status: 400 });
  }
  return wydajDokument(req, "raport", dane?.id, dane?.token);
}
