// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Anulowanie subskrypcji w Stripe — wspólne dla webhooka witryny i trasy wewnętrznej wołanej przez Worker
// (D12: zdarzenia Stripe wprost do Workera; klucz Stripe jest wyłącznie w witrynie).
export const SUBSCRIPTION_ID = /^sub_[A-Za-z0-9]+$/;

export type Relation = "related" | "unrelated" | "error";

export const objectId = (v: unknown): string | null =>
  typeof v === "string" ? v : v && typeof v === "object" && typeof (v as { id?: unknown }).id === "string" ? (v as { id: string }).id : null;

// Subskrypcja już anulowana liczy się jako sukces, więc ponowienie jest bezpieczne.
export async function cancelSubscription(id: string): Promise<boolean> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !SUBSCRIPTION_ID.test(id)) {
    console.error(`Stripe: nie można anulować subskrypcji ${id} — brak STRIPE_SECRET_KEY albo błędny identyfikator`);
    return false;
  }
  const url = `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(id)}`;
  const headers = { Authorization: `Bearer ${key}` };
  try {
    const res = await fetch(url, { method: "DELETE", headers, signal: AbortSignal.timeout(10_000) });
    if (res.ok) return true;
    const state = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
    const sub = (await state.json().catch(() => ({}))) as { status?: string };
    if (state.ok && sub.status === "canceled") return true;
    console.error(`Stripe nie anulował subskrypcji ${id} (HTTP ${res.status})`);
  } catch (error) {
    console.error(`Anulowanie subskrypcji ${id} nieudane`, error);
  }
  return false;
}

// `null` przy błędzie sieci albo odpowiedzi 5xx (do ponowienia).
async function readStripe(path: string, key: string): Promise<{ ok: boolean; data: Record<string, unknown> } | null> {
  try {
    const res = await fetch(`https://api.stripe.com/v1/${path}`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status >= 500) return null;
    return { ok: res.ok, data: ((await res.json().catch(() => ({}))) ?? {}) as Record<string, unknown> };
  } catch {
    return null;
  }
}

// Czy zwrócona płatność należy do subskrypcji wskazanej przez Workera (PŁ-06; konto Stripe jest wspólne).
// Łańcuch: subskrypcja e-kancelarii → ten sam klient → faktura płatności → ta sama subskrypcja.
export async function refundRelatesToSubscription(charge: Record<string, unknown>, sub: string, key: string): Promise<Relation> {
  const subscription = await readStripe(`subscriptions/${encodeURIComponent(sub)}`, key);
  if (!subscription) return "error";
  const s = subscription.data as { customer?: unknown; metadata?: Record<string, string> };
  if (!subscription.ok || s.metadata?.serwis !== "e-kancelaria") return "unrelated";
  const chargeCustomer = objectId(charge.customer);
  if (chargeCustomer && objectId(s.customer) && chargeCustomer !== objectId(s.customer)) return "unrelated";

  let invoice = objectId(charge.invoice);
  const intent = objectId(charge.payment_intent);
  if (!invoice && intent) {
    const payments = await readStripe(
      `invoice_payments?payment[type]=payment_intent&payment[payment_intent]=${encodeURIComponent(intent)}&limit=1`, key,
    );
    if (!payments) return "error";
    const first = (payments.data.data as Array<{ invoice?: unknown }> | undefined)?.[0];
    invoice = payments.ok ? objectId(first?.invoice) : null;
  }
  if (!invoice) return "unrelated";
  const read = await readStripe(`invoices/${encodeURIComponent(invoice)}`, key);
  if (!read) return "error";
  if (!read.ok) return "unrelated";
  const f = read.data as { subscription?: unknown; parent?: { subscription_details?: { subscription?: unknown } } };
  const invoiceSub = objectId(f.subscription) ?? objectId(f.parent?.subscription_details?.subscription);
  return invoiceSub === sub ? "related" : "unrelated";
}
