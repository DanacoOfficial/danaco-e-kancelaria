import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";
import { verifyStripeSignature } from "@/lib/stripe-signature";
import { kwotaBruttoZamowienia, kwotaOplaconaZgodna } from "@/lib/pricing";

export const runtime = "nodejs";


interface OdpowiedzWorkera {
  anulujSubskrypcje?: string;
}

/**
 * Przekazanie zdarzenia Stripe do Workera podpisem HMAC. Zwraca treść odpowiedzi, gdy
 * Worker potwierdził przyjęcie, albo `null`. Trzy próby z narastającą przerwą.
 */
async function przekazDoWorkera(ladunek: string, typ: string): Promise<OdpowiedzWorkera | null> {
  const workerSecret = process.env.WORKER_SECRET;
  if (!workerSecret) {
    console.error("Webhook: brak WORKER_SECRET — zdarzenie", typ);
    return null;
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
      if (res.ok) return ((await res.json().catch(() => ({}))) ?? {}) as OdpowiedzWorkera;
      console.error(`Webhook ${typ}: Worker odpowiedział ${res.status} (próba ${proba}/3)`);
    } catch (blad) {
      console.error(`Webhook ${typ}: przekazanie nieudane (próba ${proba}/3)`, blad);
    }
    if (proba < 3) await new Promise((r) => setTimeout(r, proba * 1000));
  }
  return null;
}

const ID_SUBSKRYPCJI = /^sub_[A-Za-z0-9]+$/;

/**
 * Anulowanie subskrypcji ze skutkiem natychmiastowym po pełnym zwrocie płatności za abonament
 * (wskazanie z Workera). Subskrypcja już anulowana liczy się jako sukces, więc ponowienie jest bezpieczne.
 */
async function anulujSubskrypcje(id: string): Promise<boolean> {
  const klucz = process.env.STRIPE_SECRET_KEY;
  if (!klucz || !ID_SUBSKRYPCJI.test(id)) {
    console.error(`Webhook: nie można anulować subskrypcji ${id} — brak STRIPE_SECRET_KEY albo błędny identyfikator`);
    return false;
  }
  const adres = `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(id)}`;
  const naglowki = { Authorization: `Bearer ${klucz}` };
  try {
    const res = await fetch(adres, {
      method: "DELETE",
      headers: naglowki,
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return true;
    const stan = await fetch(adres, { headers: naglowki, signal: AbortSignal.timeout(10_000) });
    const sub = (await stan.json().catch(() => ({}))) as { status?: string };
    if (stan.ok && sub.status === "canceled") return true;
    console.error(`Webhook: Stripe nie anulował subskrypcji ${id} (HTTP ${res.status})`);
  } catch (blad) {
    console.error(`Webhook: anulowanie subskrypcji ${id} nieudane`, blad);
  }
  return false;
}

type Powiazanie = "powiazany" | "niepowiazany" | "blad";

/** Odczyt obiektu z API Stripe; `null` przy błędzie sieci albo odpowiedzi 5xx (do ponowienia). */
async function odczytStripe(sciezka: string, klucz: string): Promise<{ ok: boolean; dane: Record<string, unknown> } | null> {
  try {
    const res = await fetch(`https://api.stripe.com/v1/${sciezka}`, {
      headers: { Authorization: `Bearer ${klucz}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status >= 500) return null;
    return { ok: res.ok, dane: ((await res.json().catch(() => ({}))) ?? {}) as Record<string, unknown> };
  } catch {
    return null;
  }
}

const idObiektu = (v: unknown): string | null =>
  typeof v === "string" ? v : v && typeof v === "object" && typeof (v as { id?: unknown }).id === "string" ? (v as { id: string }).id : null;

/**
 * Czy zwrócona płatność należy do subskrypcji wskazanej przez Workera (PŁ-06). Konto Stripe jest wspólne
 * z innymi serwisami, a Worker wybiera abonament także po samym kliencie Stripe — zwrot niezwiązanej
 * płatności tego klienta nie może kończyć cudzej ani naszej, opłaconej subskrypcji. Wymagany łańcuch:
 * subskrypcja e-kancelarii → ten sam klient → faktura zwróconej płatności → ta sama subskrypcja.
 * Faktura płatności: pole `invoice` obciążenia (API sprzed 2025-03-31) albo wykaz `invoice_payments`.
 */
async function zwrotDotyczySubskrypcji(obciazenie: Record<string, unknown>, sub: string, klucz: string): Promise<Powiazanie> {
  const subskrypcja = await odczytStripe(`subscriptions/${encodeURIComponent(sub)}`, klucz);
  if (!subskrypcja) return "blad";
  const s = subskrypcja.dane as { status?: string; customer?: unknown; metadata?: Record<string, string> };
  if (!subskrypcja.ok || s.metadata?.serwis !== "e-kancelaria") return "niepowiazany";
  const klientObciazenia = idObiektu(obciazenie.customer);
  if (klientObciazenia && idObiektu(s.customer) && klientObciazenia !== idObiektu(s.customer)) return "niepowiazany";

  let faktura = idObiektu(obciazenie.invoice);
  const intencja = idObiektu(obciazenie.payment_intent);
  if (!faktura && intencja) {
    const platnosci = await odczytStripe(
      `invoice_payments?payment[type]=payment_intent&payment[payment_intent]=${encodeURIComponent(intencja)}&limit=1`, klucz,
    );
    if (!platnosci) return "blad";
    const pierwsza = (platnosci.dane.data as Array<{ invoice?: unknown }> | undefined)?.[0];
    faktura = platnosci.ok ? idObiektu(pierwsza?.invoice) : null;
  }
  if (!faktura) return "niepowiazany";
  const odczyt = await odczytStripe(`invoices/${encodeURIComponent(faktura)}`, klucz);
  if (!odczyt) return "blad";
  if (!odczyt.ok) return "niepowiazany";
  const f = odczyt.dane as { subscription?: unknown; parent?: { subscription_details?: { subscription?: unknown } } };
  const subFaktury = idObiektu(f.subscription) ?? idObiektu(f.parent?.subscription_details?.subscription);
  return subFaktury === sub ? "powiazany" : "niepowiazany";
}

// Zdarzenia, które zmieniają stan sprawy. Endpoint w panelu Stripe musi je subskrybować.
const ZAKUP = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];
const PLATNOSC = [
  "checkout.session.async_payment_failed",
  // Porzucona kasa abonamentu: Worker zwalnia rezerwację adresu bez czekania na wygaśnięcie lease.
  "checkout.session.expired",
  "charge.refunded",
  "charge.dispute.created",
  "charge.dispute.closed",
  // Cykl życia abonamentów (konto Stripe jest wspólne: Worker pomija subskrypcje innych serwisów).
  "invoice.paid",
  "invoice.payment_failed",
  "customer.subscription.updated",
  "customer.subscription.deleted",
];

function dodatkiZMetadanych(addons: string | undefined): string[] {
  return (addons ?? "").split(",").map((d) => d.trim()).filter(Boolean);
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
    // Pełny zwrot za abonament: Worker wygasił dostęp, subskrypcję w Stripe kończy witryna.
    // Niepowodzenie → 502, Stripe ponowi dostawę, a Worker wskaże tę samą subskrypcję.
    if (event.type === "charge.refunded" && przekazane.anulujSubskrypcje) {
      const sub = przekazane.anulujSubskrypcje;
      const klucz = process.env.STRIPE_SECRET_KEY;
      const powiazanie = klucz && ID_SUBSKRYPCJI.test(sub)
        ? await zwrotDotyczySubskrypcji(event.data.object, sub, klucz)
        : "blad";
      if (powiazanie === "blad") {
        return NextResponse.json({ error: "Nie sprawdzono powiązania zwrotu z subskrypcją" }, { status: 502 });
      }
      if (powiazanie === "niepowiazany") {
        // Bez jednoznacznego powiązania nie anulujemy niczego w Stripe; decyzję podejmuje obsługa.
        console.error(`Webhook: zwrot ${String(event.data.object.id ?? "")} bez powiązania z subskrypcją ${sub} — anulowanie wstrzymane`);
        await przekazDoWorkera(JSON.stringify({
          ...(event.id ? { id: `ekancelaria.anulowanie_wstrzymane:${event.id}` } : {}),
          type: "ekancelaria.anulowanie_wstrzymane",
          data: { object: { subskrypcja: sub, obciazenie: String(event.data.object.id ?? ""), zdarzenie: event.id ?? "" } },
        }), "ekancelaria.anulowanie_wstrzymane");
        return NextResponse.json({ received: true, anulowanie: "wstrzymane" });
      }
      if (!(await anulujSubskrypcje(sub))) {
        return NextResponse.json({ error: "Nie anulowano subskrypcji" }, { status: 502 });
      }
    }
    return NextResponse.json({ received: true });
  }

  if (!ZAKUP.includes(event.type)) {
    return NextResponse.json({ received: true, handled: false });
  }

  const sesja = event.data.object as {
    id?: string;
    /** Chwila utworzenia sesji Stripe (sekundy Unix). */
    created?: number;
    amount_total?: number;
    payment_status?: string;
    payment_intent?: string | null;
    subscription?: string | { id?: string } | null;
    metadata?: { planId?: string; caseId?: string; addons?: string; zamowienieId?: string };
  };
  // Druga opłacona sesja tego samego zamówienia (PŁ-01): Worker wskazuje jej subskrypcję do anulowania.
  // Anulujemy wyłącznie subskrypcję tej sesji — inna wartość z Workera nie ma powiązania ze zdarzeniem.
  const nadmiarowa = async (odpowiedz: OdpowiedzWorkera): Promise<NextResponse | null> => {
    const sub = odpowiedz.anulujSubskrypcje;
    if (!sub) return null;
    if (sub !== idObiektu(sesja.subscription)) {
      console.error(`Webhook: Worker wskazał subskrypcję ${sub} spoza sesji ${sesja.id} — anulowanie wstrzymane`);
      return null;
    }
    return (await anulujSubskrypcje(sub)) ? null : NextResponse.json({ error: "Nie anulowano subskrypcji" }, { status: 502 });
  };
  // Zamówienie produktu spoza kreatora (abonament, LexArena, VIP): kwotę i walutę sprawdza Worker
  // względem zamówienia zapisanego przed płatnością, więc cennik pakietów tu nie obowiązuje.
  if (sesja.metadata?.zamowienieId) {
    const przekazane = await przekazDoWorkera(body, event.type);
    if (!przekazane) {
      console.error(`Webhook: nie przekazano zamówienia produktu do Workera — sesja=${sesja.id}`);
      return NextResponse.json({ error: "Nie przekazano do systemu zamówień" }, { status: 502 });
    }
    return (await nadmiarowa(przekazane)) ?? NextResponse.json({ received: true });
  }
  // Sesja bez sprawy pochodzi z innego serwisu na wspólnym koncie — 200, bez ponowień.
  if (!sesja.metadata?.caseId) {
    return NextResponse.json({ received: true, handled: false, powod: "obca_sesja" });
  }

  // Podpis dowodzi nadawcy, nie kwoty — ostatnia kontrola ceny przed analizą.
  const dodatki = dodatkiZMetadanych(sesja.metadata.addons);
  const oczekiwanaKwota = kwotaBruttoZamowienia(sesja.metadata.planId ?? "", dodatki);
  if (!kwotaOplaconaZgodna(sesja.amount_total, sesja.metadata.planId ?? "", dodatki, sesja.created)) {
    console.error(
      `Webhook: kwota albo pakiet niezgodne z cennikiem — planId=${sesja.metadata.planId}, zaplacono ${sesja.amount_total}, oczekiwano ${oczekiwanaKwota}, sesja=${sesja.id}, sprawa=${sesja.metadata.caseId}`
    );
    // Ponowienia Stripe niczego tu nie naprawią; obsługa dostaje alert i decyduje o zwrocie.
    const alert = JSON.stringify({
      // Identyfikator pochodny od zdarzenia Stripe: ponowiona dostawa nie wysyła drugiego alertu.
      ...(event.id ? { id: `ekancelaria.kwota_niezgodna:${event.id}` } : {}),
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
  return (await nadmiarowa(przekazano)) ?? NextResponse.json({ received: true });
}
