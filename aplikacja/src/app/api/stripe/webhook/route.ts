import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";
import { verifyStripeSignature } from "@/lib/stripe-signature";
import { kwotaZamowienia } from "@/lib/pricing";

export const runtime = "nodejs";


/**
 * Przekazanie zdarzenia Stripe do Workera podpisem HMAC. Zwraca `true`, gdy
 * Worker potwierdził przyjęcie. Trzy próby z narastającą przerwą.
 */
async function przekazDoWorkera(ladunek: string, typ: string): Promise<boolean> {
  const workerSecret = process.env.WORKER_SECRET;
  if (!workerSecret) {
    console.error("Webhook: brak WORKER_SECRET — zdarzenie", typ);
    return false;
  }
  const workerUrl = process.env.WORKER_URL || "https://api.e-kancelaria.app";
  for (let proba = 1; proba <= 3; proba++) {
    try {
      const kontroler = new AbortController();
      const zegar = setTimeout(() => kontroler.abort(), 10_000);
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const signature = createHmac("sha256", workerSecret)
        .update(`${timestamp}.${ladunek}`, "utf8")
        .digest("hex");
      const res = await fetch(`${workerUrl}/webhook`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Worker-Timestamp": timestamp,
          "X-Worker-Signature": signature,
        },
        body: ladunek,
        signal: kontroler.signal,
      });
      clearTimeout(zegar);
      if (res.ok) return true;
      console.error(`Webhook ${typ}: Worker odpowiedział ${res.status} (próba ${proba}/3)`);
    } catch (blad) {
      console.error(`Webhook ${typ}: przekazanie nieudane (próba ${proba}/3)`, blad);
    }
    if (proba < 3) await new Promise((r) => setTimeout(r, proba * 1000));
  }
  return false;
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  const sig = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig) {
    return NextResponse.json({ error: "Brak nagłówka stripe-signature" }, { status: 400 });
  }

  if (!secret) {
    return NextResponse.json({ error: "Brak konfiguracji STRIPE_WEBHOOK_SECRET" }, { status: 500 });
  }

  if (!verifyStripeSignature(body, sig, secret)) {
    return NextResponse.json({ error: "Nieprawidłowy podpis" }, { status: 400 });
  }

  let event: { type: string; data: { object: Record<string, unknown> } };
  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Nieprawidłowy JSON" }, { status: 400 });
  }

  // Zdarzenie zakupu pakietu — po nim rusza analiza sprawy, więc nieudane
  // przekazanie musi skończyć się kodem 5xx (Stripe ponawia przez trzy doby).
  const ZAKUP = "checkout.session.completed";
  // Cykl życia subskrypcji (§ 8): utworzenie, odnowienie, wygaśnięcie,
  // nieudana płatność, rezygnacja i koniec okresu bezpłatnego. Do 07.09.2026
  // te zdarzenia odpadały na białej liście i ginęły bez śladu — Stripe dostawał
  // `handled: false`, a stan konta nigdy się nie zmieniał.
  const SUBSKRYPCJA = [
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
    "customer.subscription.trial_will_end",
    "invoice.payment_succeeded",
    "invoice.payment_failed",
    "invoice.paid",
  ];

  if (event.type !== ZAKUP && !SUBSKRYPCJA.includes(event.type)) {
    return NextResponse.json({ received: true, handled: false });
  }

  if (SUBSKRYPCJA.includes(event.type)) {
    // Zdarzenia subskrypcji przekazujemy tym samym podpisanym kanałem, ale
    // nieudane przekazanie kończymy kodem 200: subskrypcja nie blokuje żadnej
    // pracy w toku, a lawina ponowień Stripe zajęłaby kanał zakupu pakietu.
    const przekazane = await przekazDoWorkera(body, event.type);
    return NextResponse.json({ received: true, handled: przekazane, typ: event.type });
  }

  if (event.type === "checkout.session.completed") {
    // Podpis dowodzi nadawcy, nie kwoty — ostatnia kontrola ceny przed analizą.
    const sesja = event.data.object as {
      id?: string;
      amount_total?: number;
      metadata?: { planId?: string; caseId?: string; addons?: string };
    };
    // Konto Stripe jest wspólne z danaco-lex.pl i danaco-nexus.pl, więc ten adres
    // dostaje też ich zakupy. Sesja bez sprawy nie jest nasza — 200, bez ponowień.
    if (!sesja.metadata?.caseId) {
      return NextResponse.json({ received: true, handled: false, powod: "obca_sesja" });
    }
    const planId = sesja.metadata?.planId ?? "";
    const dodatki = (sesja.metadata?.addons ?? "").split(",").map((d) => d.trim()).filter(Boolean);
    const oczekiwanaKwota = kwotaZamowienia(planId, dodatki);

    if (oczekiwanaKwota === null) {
      console.error(
        `Webhook: nieznany pakiet w metadanych — planId=${planId}, sesja=${sesja.id}, sprawa=${sesja.metadata?.caseId}`
      );
      return NextResponse.json({ error: "Nieznany pakiet" }, { status: 400 });
    }

    if (sesja.amount_total !== oczekiwanaKwota) {
      console.error(
        `Webhook: kwota niezgodna z cennikiem — pakiet ${planId} + [${dodatki.join(",")}], zaplacono ${sesja.amount_total}, oczekiwano ${oczekiwanaKwota}, sesja=${sesja.id}, sprawa=${sesja.metadata?.caseId}`
      );
      return NextResponse.json({ error: "Kwota niezgodna z cennikiem" }, { status: 409 });
    }

    // Przekaż do LexAI Worker z shared secret (z timeout i retry)
    const workerSecret = process.env.WORKER_SECRET;
    if (!workerSecret) {
      console.error("WORKER_SECRET is not configured");
      return NextResponse.json({ error: "Brak konfiguracji WORKER_SECRET" }, { status: 500 });
    }
    const workerUrl = process.env.WORKER_URL || "https://api.e-kancelaria.app";

    const MAX_RETRIES = 3;
    const TIMEOUT_MS = 10_000;
    let przekazano = false;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

        const payload = JSON.stringify(event);
        const timestamp = Math.floor(Date.now() / 1000).toString();
        const signature = createHmac("sha256", workerSecret)
          .update(`${timestamp}.${payload}`, "utf8")
          .digest("hex");

        const res = await fetch(`${workerUrl}/webhook`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Worker-Timestamp": timestamp,
            "X-Worker-Signature": signature,
          },
          body: payload,
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (res.ok) { przekazano = true; break; }
        console.error(`Worker webhook error (attempt ${attempt}/${MAX_RETRIES}):`, res.status);
      } catch (err) {
        console.error(`Worker webhook fetch error (attempt ${attempt}/${MAX_RETRIES}):`, err);
      }

      if (attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, attempt * 1000));
      }
    }

    // Odpowiedz 200 po nieudanym przekazaniu konczyla sprawe: Stripe nie ponawial,
    // a sprawa zostawala w 'pending' bez analizy — tak powstalo piec zawieszonych
    // zgloszen. Przy 5xx Stripe ponawia zdarzenie przez trzy doby.
    if (!przekazano) {
      console.error(`Webhook: nie przekazano do Workera — sesja=${sesja.id}, sprawa=${sesja.metadata?.caseId}`);
      return NextResponse.json({ error: "Nie przekazano do systemu analiz" }, { status: 502 });
    }
  }

  return NextResponse.json({ received: true });
}
