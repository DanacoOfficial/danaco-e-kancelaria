import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";
import { verifyStripeSignature } from "@/lib/stripe-signature";
import { BASE_PLANS, PREMIUM_PLAN, ADDONS } from "@/data/plans";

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

// Zdarzenia, które zmieniają stan sprawy. Endpoint w panelu Stripe musi je subskrybować.
const ZAKUP = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];
const PLATNOSC = [
  "checkout.session.async_payment_failed",
  "charge.refunded",
  "charge.dispute.created",
  "charge.dispute.closed",
];

function kwotaCennika(planId: string | undefined, addons: string | undefined): number | null {
  const pakiet = [...BASE_PLANS, PREMIUM_PLAN].find((p) => p.id === planId);
  if (!pakiet) return null;
  const dodatki = (addons ?? "").split(",").map((d) => d.trim()).filter(Boolean);
  let suma = pakiet.price;
  for (const id of dodatki) {
    const dodatek = ADDONS.find((a) => a.id === id);
    if (!dodatek || !pakiet.addonsAllowed.includes(id)) return null;
    suma += dodatek.price;
  }
  return suma * 100;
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

  let event: { id?: string; type: string; data: { object: Record<string, unknown> } };
  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Nieprawidłowy JSON" }, { status: 400 });
  }

  if (PLATNOSC.includes(event.type)) {
    // Konto Stripe jest wspólne z innymi serwisami; Worker sam rozpozna, czy zwrot
    // albo spór dotyczy sprawy e-kancelarii. Nieudane przekazanie → 502 i ponowienie.
    const przekazane = await przekazDoWorkera(body, event.type);
    if (!przekazane) {
      return NextResponse.json({ error: "Nie przekazano do systemu analiz" }, { status: 502 });
    }
    return NextResponse.json({ received: true });
  }

  if (!ZAKUP.includes(event.type)) {
    return NextResponse.json({ received: true, handled: false });
  }

  const sesja = event.data.object as {
    id?: string;
    amount_total?: number;
    payment_status?: string;
    payment_intent?: string | null;
    metadata?: { planId?: string; caseId?: string; addons?: string };
  };
  // Sesja bez sprawy pochodzi z innego serwisu na wspólnym koncie — 200, bez ponowień.
  if (!sesja.metadata?.caseId) {
    return NextResponse.json({ received: true, handled: false, powod: "obca_sesja" });
  }

  // Podpis dowodzi nadawcy, nie kwoty — ostatnia kontrola ceny przed analizą.
  const oczekiwanaKwota = kwotaCennika(sesja.metadata.planId, sesja.metadata.addons);
  if (oczekiwanaKwota === null || sesja.amount_total !== oczekiwanaKwota) {
    console.error(
      `Webhook: kwota albo pakiet niezgodne z cennikiem — planId=${sesja.metadata.planId}, zaplacono ${sesja.amount_total}, oczekiwano ${oczekiwanaKwota}, sesja=${sesja.id}, sprawa=${sesja.metadata.caseId}`
    );
    // Ponowienia Stripe niczego tu nie naprawią; obsługa dostaje alert i decyduje o zwrocie.
    const alert = JSON.stringify({
      type: "ekancelaria.kwota_niezgodna",
      data: {
        object: {
          sprawa: sesja.metadata.caseId,
          sesja: sesja.id ?? "",
          payment_intent: sesja.payment_intent ?? "",
          pakiet: sesja.metadata.planId ?? "",
          dodatki: sesja.metadata.addons ?? "",
          zaplacono_gr: sesja.amount_total ?? "",
          oczekiwano_gr: oczekiwanaKwota ?? "nieznany pakiet",
        },
      },
    });
    await przekazDoWorkera(alert, "ekancelaria.kwota_niezgodna");
    return NextResponse.json({ received: true, handled: false, powod: "kwota_niezgodna" });
  }

  // Odpowiedź 200 po nieudanym przekazaniu kończyła sprawę: Stripe nie ponawiał,
  // a sprawa zostawała w 'pending' bez analizy. Przy 5xx Stripe ponawia przez trzy doby.
  const przekazano = await przekazDoWorkera(body, event.type);
  if (!przekazano) {
    console.error(`Webhook: nie przekazano do Workera — sesja=${sesja.id}, sprawa=${sesja.metadata.caseId}`);
    return NextResponse.json({ error: "Nie przekazano do systemu analiz" }, { status: 502 });
  }
  return NextResponse.json({ received: true });
}
