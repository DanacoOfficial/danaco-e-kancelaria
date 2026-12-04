// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Worker wywołuje tę trasę przy samodzielnym usunięciu konta (rejestr § 13.2 pkt 1): konto znika od razu,
// więc płacąca subskrypcja nie może zostać bez konta. Klucz Stripe jest tylko po stronie witryny, dlatego anulowanie
// wykonuje ona; Worker usuwa konto dopiero po potwierdzeniu, że każda subskrypcja jest anulowana.
// Dostęp wyłącznie z sekretem Workera.
const MAKS_SUBSKRYPCJI = 50;
const WZOR_SUBSKRYPCJI = /^sub_[A-Za-z0-9]{6,80}$/;

function sekretZgodny(podany: string | null): boolean {
  const oczekiwany = process.env.WORKER_SECRET || "";
  if (!podany || !oczekiwany) return false;
  const a = Buffer.from(podany);
  const b = Buffer.from(oczekiwany);
  return a.length === b.length && timingSafeEqual(a, b);
}

type Wynik = "anulowana" | "juz_nieistnieje" | "blad";

async function anuluj(klucz: string, id: string): Promise<Wynik> {
  try {
    const odp = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${klucz}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (odp.ok) return "anulowana";
    // Subskrypcja już anulowana lub usunięta w Stripe: cel (brak dalszych obciążeń) jest osiągnięty.
    if (odp.status === 404) return "juz_nieistnieje";
    console.error(`Anulowanie subskrypcji: Stripe odpowiedział ${odp.status}`);
    return "blad";
  } catch (err) {
    console.error("Anulowanie subskrypcji:", err instanceof Error ? err.message : String(err));
    return "blad";
  }
}

export async function POST(req: NextRequest) {
  if (!sekretZgodny(req.headers.get("x-worker-secret"))) {
    return NextResponse.json({ error: "Brak uprawnień" }, { status: 401 });
  }
  const klucz = process.env.STRIPE_SECRET_KEY;
  if (!klucz) return NextResponse.json({ error: "Brak konfiguracji płatności" }, { status: 500 });
  let dane: { subskrypcje?: unknown };
  try {
    dane = (await req.json()) as { subskrypcje?: unknown };
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe dane" }, { status: 400 });
  }
  const lista = dane.subskrypcje;
  if (
    !Array.isArray(lista) || lista.length === 0 || lista.length > MAKS_SUBSKRYPCJI
    || lista.some((id) => typeof id !== "string" || !WZOR_SUBSKRYPCJI.test(id))
  ) {
    return NextResponse.json({ error: "Nieprawidłowe dane" }, { status: 400 });
  }
  const wyniki: Record<string, Wynik> = {};
  for (const id of lista as string[]) wyniki[id] = await anuluj(klucz, id);
  const wszystkie = Object.values(wyniki).every((w) => w !== "blad");
  return NextResponse.json({ ok: wszystkie, wyniki }, { status: wszystkie ? 200 : 502, headers: { "Cache-Control": "no-store" } });
}
