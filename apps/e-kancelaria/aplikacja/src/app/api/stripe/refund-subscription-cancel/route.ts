// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { cancelSubscription, refundRelatesToSubscription, SUBSCRIPTION_ID } from "@/lib/stripe-subscriptions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// D12: Worker odbiera zdarzenia Stripe wprost (POST /stripe/webhook), a klucz Stripe jest tylko w witrynie.
// Po zwrocie za abonament (charge) albo przy drugiej opłaconej sesji (bez charge) Worker prosi tu o anulowanie.
// Dostęp wyłącznie z sekretem Workera; wynik: cancelled | unrelated, błąd Stripe → 502 (Worker odpowie Stripe 502).
function secretMatches(given: string | null): boolean {
  const expected = process.env.WORKER_SECRET || "";
  if (!given || !expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: NextRequest) {
  if (!secretMatches(req.headers.get("x-worker-secret"))) {
    return NextResponse.json({ error: "Brak uprawnień" }, { status: 401, headers: NO_STORE });
  }
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return NextResponse.json({ error: "Brak konfiguracji płatności" }, { status: 500, headers: NO_STORE });
  let body: { subscription?: unknown; charge?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe dane" }, { status: 400, headers: NO_STORE });
  }
  const subscription = typeof body.subscription === "string" ? body.subscription : "";
  const charge = body.charge && typeof body.charge === "object" ? (body.charge as Record<string, unknown>) : null;
  if (!SUBSCRIPTION_ID.test(subscription) || (body.charge !== undefined && body.charge !== null && !charge)) {
    return NextResponse.json({ error: "Nieprawidłowe dane" }, { status: 400, headers: NO_STORE });
  }
  if (charge) {
    const relation = await refundRelatesToSubscription(charge, subscription, key);
    if (relation === "error") return NextResponse.json({ error: "Nie sprawdzono powiązania" }, { status: 502, headers: NO_STORE });
    if (relation === "unrelated") return NextResponse.json({ result: "unrelated" }, { headers: NO_STORE });
  }
  if (!(await cancelSubscription(subscription))) {
    return NextResponse.json({ error: "Nie anulowano subskrypcji" }, { status: 502, headers: NO_STORE });
  }
  return NextResponse.json({ result: "cancelled" }, { headers: NO_STORE });
}
