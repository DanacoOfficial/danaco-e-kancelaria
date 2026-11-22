// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { usunDokumentySprawy } from "@/lib/dokumenty-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Worker wywołuje tę trasę po usunięciu konta (RODO art. 17): PDF-y pisma i raportu zawierają dane stron
// (adres, PESEL), a leżą w pamięci na dysku witryny, której Worker nie sięga. Dostęp wyłącznie z sekretem Workera.
const MAKS_SPRAW = 200;

function sekretZgodny(podany: string | null): boolean {
  const oczekiwany = process.env.WORKER_SECRET || "";
  if (!podany || !oczekiwany) return false;
  const a = Buffer.from(podany);
  const b = Buffer.from(oczekiwany);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  if (!sekretZgodny(req.headers.get("x-worker-secret"))) {
    return NextResponse.json({ error: "Brak uprawnień" }, { status: 401 });
  }
  let dane: { ids?: unknown };
  try {
    dane = (await req.json()) as { ids?: unknown };
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe dane" }, { status: 400 });
  }
  if (!Array.isArray(dane.ids) || dane.ids.length === 0 || dane.ids.length > MAKS_SPRAW || dane.ids.some((id) => typeof id !== "string")) {
    return NextResponse.json({ error: "Nieprawidłowe dane" }, { status: 400 });
  }
  let usuniete = 0;
  for (const id of dane.ids as string[]) usuniete += await usunDokumentySprawy(id);
  return NextResponse.json({ ok: true, usuniete }, { headers: { "Cache-Control": "no-store" } });
}
