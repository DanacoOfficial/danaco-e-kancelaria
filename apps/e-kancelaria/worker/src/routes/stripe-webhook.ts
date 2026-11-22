// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { Env } from "../index";
import type { KontekstWykonania } from "../lib/ctx";
import { verifyStripeSignature } from "../lib/stripe-signature";
import { zapiszZdarzenie } from "../lib/dziennik";
import { alertOperatora } from "../lib/alert-operatora";
import { processStripeEvent } from "./webhook";

// D12: POST /stripe/webhook — zdarzenia Stripe wprost do Workera (endpoint we_1UV1M0KLr7WwrdozlEhAF6OL),
// bez zależności od danaco-server. Droga przez witrynę (POST /webhook) zostaje zapasowa na okres przejściowy.

type StripeEvent = { id?: string; type?: string; data?: { object?: Record<string, unknown> } };

const PURCHASE_EVENTS = new Set(["checkout.session.completed", "checkout.session.async_payment_succeeded"]);
const SUBSCRIPTION_ID = /^sub_[A-Za-z0-9]+$/;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

function text(v: unknown): string | null {
  return typeof v === "string" && v ? v : null;
}

function objectId(v: unknown): string | null {
  return text(v) ?? (v && typeof v === "object" ? text((v as { id?: unknown }).id) : null);
}

// Konto Stripe jest wspólne z innymi serwisami: sesja zakupu bez caseId i bez zamowienieId nie jest nasza.
// Tak samo filtruje witryna („obca_sesja”) — 200 bez obsługi, żeby Stripe nie ponawiał.
export function isForeignPurchase(event: StripeEvent): boolean {
  if (!PURCHASE_EVENTS.has(event.type ?? "")) return false;
  const meta = (event.data?.object?.metadata ?? {}) as Record<string, unknown>;
  return !text(meta.caseId) && !text(meta.zamowienieId);
}

type CancelOutcome = "cancelled" | "unrelated" | "error";

// Klucz Stripe jest wyłącznie w witrynie: anulowanie (i przy zwrocie sprawdzenie powiązania płatności
// z subskrypcją, PŁ-06) wykonuje jej trasa wewnętrzna z sekretem Workera.
async function cancelViaSite(env: Env, subscription: string, charge: Record<string, unknown> | null): Promise<CancelOutcome> {
  if (!env.WORKER_SECRET || !SUBSCRIPTION_ID.test(subscription)) return "error";
  const base = env.FRONTEND_URL || "https://e-kancelaria.app";
  try {
    const res = await fetch(`${base}/api/stripe/refund-subscription-cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Worker-Secret": env.WORKER_SECRET, Origin: "https://e-kancelaria.app" },
      body: JSON.stringify({
        subscription,
        charge: charge
          ? { id: text(charge.id), customer: objectId(charge.customer), invoice: objectId(charge.invoice), payment_intent: objectId(charge.payment_intent) }
          : null,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return "error";
    const body = (await res.json().catch(() => ({}))) as { result?: string };
    return body.result === "cancelled" ? "cancelled" : body.result === "unrelated" ? "unrelated" : "error";
  } catch {
    return "error";
  }
}

export async function handleStripeWebhook(request: Request, env: Env, ctx: KontekstWykonania): Promise<Response> {
  const rawBody = await request.text();
  const check = await verifyStripeSignature(rawBody, request.headers.get("Stripe-Signature"), env.STRIPE_WEBHOOK_SECRET_WORKER);
  if (check === "missing_secret") {
    // 500: Stripe ponawia przez 3 doby, a droga przez witrynę działa dalej — zdarzenie nie przepada.
    await zapiszZdarzenie(env, "blad.konfiguracja", { kod: "brak_stripe_webhook_secret_worker" }, "error");
    return json({ error: "Brak konfiguracji webhooka" }, 500);
  }
  if (check !== "ok") return json({ error: "Nieprawidłowy podpis", kod: check }, 400);

  let event: StripeEvent;
  try {
    event = JSON.parse(rawBody) as StripeEvent;
  } catch {
    return json({ error: "Nieprawidłowy JSON" }, 400);
  }
  if (isForeignPurchase(event)) return json({ received: true, handled: false, powod: "obca_sesja" });

  const response = await processStripeEvent(rawBody, env, ctx);
  if (!response.ok) return response;
  const result = (await response.clone().json().catch(() => ({}))) as { anulujSubskrypcje?: unknown };
  const subscription = text(result.anulujSubskrypcje);
  if (!subscription) return response;

  const object = event.data?.object ?? {};
  if (event.type === "charge.refunded") {
    const outcome = await cancelViaSite(env, subscription, object);
    if (outcome === "error") return json({ error: "Nie anulowano subskrypcji" }, 502);
    if (outcome === "unrelated") {
      const held = JSON.stringify({
        ...(event.id ? { id: `ekancelaria.anulowanie_wstrzymane:${event.id}` } : {}),
        type: "ekancelaria.anulowanie_wstrzymane",
        data: { object: { subskrypcja: subscription, obciazenie: text(object.id) ?? "", zdarzenie: event.id ?? "" } },
      });
      await processStripeEvent(held, env, ctx);
      return json({ received: true, anulowanie: "wstrzymane" });
    }
    return json({ received: true, anulowanie: "wykonane" });
  }
  // Druga opłacona sesja tego samego zamówienia (PŁ-01): anulujemy wyłącznie subskrypcję tej sesji.
  if (PURCHASE_EVENTS.has(event.type ?? "")) {
    if (subscription !== objectId(object.subscription)) {
      await zapiszZdarzenie(env, "platnosc.anulowanie_wstrzymane", { kod: "subskrypcja_spoza_sesji" }, "warn");
      return response;
    }
    if ((await cancelViaSite(env, subscription, null)) !== "cancelled") {
      // Ponowiona dostawa trafi w „powtórkę” bez wskazania subskrypcji — obsługa musi wiedzieć od razu.
      await alertOperatora(env, "Nie anulowano nadmiarowej subskrypcji po drugiej płatności — anuluj ręcznie w Stripe", {
        subskrypcja: subscription, sesja: text(object.id) ?? "", zdarzenie: event.id ?? "",
      });
      return json({ error: "Nie anulowano subskrypcji" }, 502);
    }
  }
  return response;
}
