// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { wydajDokument } from "@/lib/trasa-dokumentu";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Pismo wydajemy wyłącznie jako PDF; składa je generator z wyniku sprawy pobranego tokenem.
const Pdf = z.object({ format: z.literal("pdf").optional(), id: z.string(), token: z.string().nullish() });

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  return wydajDokument(req, "pismo", p.get("id"), p.get("token"));
}

export async function POST(req: NextRequest) {
  let dane: unknown;
  try {
    dane = await req.json();
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe dane" }, { status: 400 });
  }
  const pdf = Pdf.safeParse(dane);
  if (!pdf.success) return NextResponse.json({ error: "Nieprawidłowe dane pisma" }, { status: 400 });
  return wydajDokument(req, "pismo", pdf.data.id, pdf.data.token);
}
