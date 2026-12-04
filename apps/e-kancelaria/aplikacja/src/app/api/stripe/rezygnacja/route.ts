// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const adresWorkera = () => process.env.WORKER_URL || "https://api.e-kancelaria.app";

/**
 * Rezygnacja z abonamentu do końca opłaconego okresu. Subskrypcję zalogowanego użytkownika wskazuje
 * Worker (sesja + sekret), Stripe ustawia cancel_at_period_end, a Worker zapisuje stan i wysyła wiadomości.
 * Ciało {"rodzaj":"konto"} dotyczy planu konta (Podstawowe, Premium, Kancelaria), bez niego — abonamentu analiz.
 */
export async function POST(request: NextRequest) {
  const klucz = process.env.STRIPE_SECRET_KEY;
  const sekret = process.env.WORKER_SECRET;
  const ciasteczko = request.cookies.get("ek_session")?.value;
  if (!klucz || !sekret) return NextResponse.json({ error: "Brak konfiguracji płatności" }, { status: 500 });
  if (!ciasteczko) return NextResponse.json({ error: "Zaloguj się, aby zarządzać abonamentem." }, { status: 401 });
  const naglowki = { "X-Worker-Secret": sekret, Cookie: `ek_session=${ciasteczko}` };
  const cialo = (await request.json().catch(() => ({}))) as { rodzaj?: unknown };
  const parametr = cialo?.rodzaj === "konto" ? "?rodzaj=konto" : "";

  try {
    const wskazanie = await fetch(`${adresWorkera()}/internal/abonament/stripe${parametr}`, { headers: naglowki, cache: "no-store", signal: AbortSignal.timeout(8000) });
    const dane = (await wskazanie.json().catch(() => ({}))) as { ok?: boolean; subskrypcja?: string; error?: string };
    if (!wskazanie.ok || !dane.subskrypcja) {
      return NextResponse.json({ error: dane.error || "Nie znaleziono aktywnego abonamentu." }, { status: wskazanie.status === 401 ? 401 : 404 });
    }

    const stripe = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(dane.subskrypcja)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${klucz}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ cancel_at_period_end: "true" }).toString(),
    });
    const subskrypcja = (await stripe.json()) as {
      current_period_end?: number;
      items?: { data?: Array<{ current_period_end?: number }> };
      error?: { message: string };
    };
    if (!stripe.ok) {
      console.error("Rezygnacja z abonamentu: Stripe odmówił:", subskrypcja.error?.message);
      return NextResponse.json({ error: "Nie udało się zapisać rezygnacji. Spróbuj ponownie lub napisz na support@e-kancelaria.app." }, { status: 502 });
    }
    const koniecOkresu = subskrypcja.current_period_end ?? subskrypcja.items?.data?.[0]?.current_period_end ?? null;
    await fetch(`${adresWorkera()}/abonament/rezygnacja${parametr}`, {
      method: "POST",
      headers: { ...naglowki, "Content-Type": "application/json" },
      body: JSON.stringify({ koniecOkresu }),
      signal: AbortSignal.timeout(8000),
    }).catch((err) => console.error("Rezygnacja zapisana w Stripe, Worker nieosiągalny:", err));
    return NextResponse.json({ ok: true, koniecOkresu });
  } catch (err) {
    console.error("Rezygnacja z abonamentu:", err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: "Wystąpił błąd serwera. Spróbuj ponownie." }, { status: 500 });
  }
}
