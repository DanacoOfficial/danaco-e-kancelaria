// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { kluczIdempotencji, sesjaKasy } from "../idempotencja";
import { kwotaZamowienia, nazwaZamowienia } from "@/lib/pricing";
import { kwotaZGroszami, rozbicieVat } from "@/lib/vat";
import { PRODUKTY_DOKUPIENIA } from "@/data/plans";
import { wyslijZdarzenieLejka } from "@/lib/lejek-serwer";
import { KATEGORIE_WORKERA } from "@/lib/produkty";

export const runtime = "nodejs";

const CheckoutSchema = z.object({
  email: z.email(),
  category: z.enum(KATEGORIE_WORKERA),
  amount: z.number().int().min(100).max(300000), // brutto: 1 zł – 3 000 zł w groszach
  caseId: z.uuid(),
  accessToken: z.string().regex(/^[0-9a-f]{64}$/i),
  planId: z.string(),
  planName: z.string().max(100).optional(),
  addons: z.array(z.string().max(40)).max(5).optional(),
  newsletterOptIn: z.boolean().optional(),
});

const WORKER_URL = process.env.WORKER_URL || "https://api.e-kancelaria.app";

interface StanSprawy {
  status: string;
  dokupienie: string | null;
  platnosc?: string | null;
  rodzic?: string | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Komunikaty 409, gdy sprawy nie wolno (ponownie) opłacić. */
const KOMUNIKATY_STANU = {
  oczekuje: "Płatność za to zgłoszenie jest w trakcie rozliczenia. Wynik pojawi się po jej zaksięgowaniu – nie płać ponownie.",
  do_wyjasnienia: "Płatność za to zgłoszenie wpłynęła i jest weryfikowana. Napisz na support@e-kancelaria.app.",
  error: "Analiza tej sprawy nie powiodła się. Napisz na support@e-kancelaria.app – pomożemy ją ponowić.",
  refunded: "Płatność za to zgłoszenie została zwrócona. Złóż nowe zgłoszenie.",
  domyslny: "To zgłoszenie zostało już opłacone. Wynik znajdziesz na stronie sprawy.",
} as const;

const KOMUNIKAT_STRIPE = "Nie udało się otworzyć płatności. Spróbuj ponownie za chwilę albo napisz na support@e-kancelaria.app.";

/**
 * Worker weryfikuje access token i e-mail z rekordem sprawy, a następnie zwraca
 * wyłącznie minimalny stan potrzebny do sprawdzenia właściwego rodzaju zakupu.
 */
async function stanSprawy(
  caseId: string, email: string, accessToken: string, ip: string | null,
): Promise<StanSprawy | null | "nieosiagalny"> {
  const sekret = process.env.WORKER_SECRET;
  if (!sekret) return "nieosiagalny";
  const naglowki: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Worker-Secret": sekret,
  };
  if (ip) naglowki["X-Klient-IP"] = ip;
  try {
    const res = await fetch(`${WORKER_URL}/internal/checkout/verify-case`, {
      method: "POST",
      headers: naglowki,
      body: JSON.stringify({ caseId, email, accessToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 404) return null;
    if (!res.ok) return "nieosiagalny";
    const d = (await res.json()) as {
      ok?: boolean; status?: string; dokupienie?: string | null; platnosc?: string | null; rodzic?: string | null;
    };
    if (d.ok !== true) return null;
    return d.status
      ? { status: d.status, dokupienie: d.dokupienie ?? null, platnosc: d.platnosc ?? null, rodzic: d.rodzic ?? null }
      : "nieosiagalny";
  } catch {
    return "nieosiagalny";
  }
}

export async function POST(request: NextRequest) {
  const key = process.env.STRIPE_SECRET_KEY;

  if (!key) {
    return NextResponse.json(
      { error: "Brak konfiguracji płatności" },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const parsed = CheckoutSchema.safeParse(body);

    if (!parsed.success) {
      console.error("Checkout validation failed:", parsed.error.issues);
      return NextResponse.json(
        { error: "Nieprawidłowe dane formularza. Sprawdź wszystkie pola i spróbuj ponownie." },
        { status: 400 }
      );
    }

    const { category, amount, caseId, accessToken, planId, newsletterOptIn } = parsed.data;
    const email = parsed.data.email.trim().toLowerCase();

    // Cena pochodzi z cennika, nie z przegladarki: kwota z formularza musi byc rowna cenie pakietu brutto
    // (netto z cennika + VAT 23%, pokazanej w podsumowaniu zamówienia).
    // Pakiet z dodatkami dozwolonymi dla pakietu albo produkt dokupiony po wyniku
    // (Rozbudowa analizy, Lex Boost, Lex Boost+) — jedna funkcja cennika z webhookiem.
    const dodatki = [...new Set(parsed.data.addons ?? [])];
    // Lex Boost+ zawiera cały zakres Lex Boost (data/plans.ts), więc oba naraz to podwójna opłata
    // za ten sam przebieg — odrzucamy, zanim cennik zsumuje oba dodatki (ARCH-02).
    if (dodatki.includes("lex-boost") && dodatki.includes("lex-boost-plus")) {
      return NextResponse.json(
        { error: "Lex Boost+ zawiera już Lex Boost. Wybierz jeden z tych dodatków." },
        { status: 400 }
      );
    }
    const nettoGr = kwotaZamowienia(planId, dodatki);
    if (nettoGr === null) {
      console.error("Checkout: pakiet albo dodatek spoza cennika", planId, dodatki.join(","));
      return NextResponse.json(
        { error: "Wybrany pakiet albo dodatek nie jest dostępny. Odśwież stronę i wybierz ponownie." },
        { status: 400 }
      );
    }
    const vat = rozbicieVat(nettoGr);
    const oczekiwanaKwota = vat.bruttoGr;
    if (amount !== oczekiwanaKwota) {
      console.error(
        `Checkout: kwota niezgodna z cennikiem — pakiet ${planId}, przyslano ${amount}, oczekiwano ${oczekiwanaKwota}`
      );
      return NextResponse.json(
        { error: "Kwota nie zgadza się z cennikiem. Odśwież stronę i spróbuj ponownie." },
        { status: 409 }
      );
    }

    const stan = await stanSprawy(caseId, email, accessToken, request.headers.get("x-real-ip"));
    if (stan === null) {
      return NextResponse.json(
        { error: "Nie znaleziono zgłoszenia. Wróć do formularza i spróbuj ponownie." },
        { status: 404 }
      );
    }
    if (stan === "nieosiagalny") {
      return NextResponse.json(
        { error: "Nie udało się potwierdzić zgłoszenia. Spróbuj ponownie za chwilę." },
        { status: 503 }
      );
    }
    if (stan.status === "pending" && stan.platnosc === "oczekuje") {
      return NextResponse.json({ error: KOMUNIKATY_STANU.oczekuje }, { status: 409 });
    }
    if (stan.status === "pending" && stan.platnosc === "do_wyjasnienia") {
      return NextResponse.json({ error: KOMUNIKATY_STANU.do_wyjasnienia }, { status: 409 });
    }
    if (stan.status !== "pending") {
      const komunikat = stan.status === "error" ? KOMUNIKATY_STANU.error
        : stan.status === "refunded" ? KOMUNIKATY_STANU.refunded
        : KOMUNIKATY_STANU.domyslny;
      return NextResponse.json({ error: komunikat }, { status: 409 });
    }
    // Dokupienie (rozbudowa, Lex Boost) płaci się tylko za sprawę dokupienia, a sprawa dokupienia tylko swoim produktem.
    const produktDokupienia = PRODUKTY_DOKUPIENIA.some((p) => p.id === planId);
    if (stan.dokupienie ? stan.dokupienie !== planId : produktDokupienia) {
      console.error(`Checkout: pakiet ${planId} niezgodny ze sprawą ${caseId.slice(0, 8)} (dokupienie: ${stan.dokupienie ?? "nie"})`);
      return NextResponse.json(
        { error: "Wybrany pakiet nie pasuje do tego zgłoszenia. Odśwież stronę i spróbuj ponownie." },
        { status: 409 }
      );
    }

    const finalAmount = oczekiwanaKwota;
    const nazwaPozycji = nazwaZamowienia(planId, dodatki);

    const origin = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";

    const params = new URLSearchParams({
      mode: "payment",
      locale: "pl",
      // Bez jawnej listy metod platnosci. Jawna lista bierze gora nad
      // konfiguracja konta Stripe, wiec wpisanie p24 — nieaktywnego na koncie
      // Danaco — odrzucalo kazda sesje. Wydanie produkcyjne z 29.07 rowniez
      // nie mialo tego pola; Stripe dobiera metody z ustawien konta.
      // Kasa zawsze w PLN: Adaptive Pricing przeliczał sesję na EUR przy wejściu spoza Polski i chował BLIK
      // (sesja 23.10 b793eeab: bancontact, eps, mb_way, satispay zamiast BLIK).
      "adaptive_pricing[enabled]": "false",
      "line_items[0][price_data][currency]": "pln",
      "line_items[0][price_data][unit_amount]": String(finalAmount),
      "line_items[0][price_data][product_data][name]": `${nazwaPozycji} — e-kancelaria.app`,
      "line_items[0][price_data][product_data][description]": `Analiza prawna online, sprawa ${caseId.slice(0, 8)}. `
        + `Cena netto ${kwotaZGroszami(vat.nettoGr)} + VAT 23% ${kwotaZGroszami(vat.vatGr)} = ${kwotaZGroszami(vat.bruttoGr)} brutto`,
      "line_items[0][quantity]": "1",
      success_url: `${origin}/wynik/${caseId}?token=${encodeURIComponent(accessToken)}`,
      cancel_url: stan.dokupienie && stan.rodzic && UUID.test(stan.rodzic)
        ? `${origin}/rozbudowa/${stan.rodzic}?anulowano=1`
        : `${origin}/zgloszenie?cancelled=true`,
      customer_email: email,
      "metadata[category]": category,
      "metadata[caseId]": caseId,
      "metadata[planId]": planId,
      "metadata[addons]": dodatki.join(","),
      "metadata[serwis]": "e-kancelaria",
      "metadata[newsletterOptIn]": newsletterOptIn ? "true" : "false",
      // Zwrot i spór dotyczą płatności, nie sesji: identyfikator sprawy musi być też tutaj.
      "payment_intent_data[metadata][caseId]": caseId,
      "payment_intent_data[metadata][serwis]": "e-kancelaria",
    });
    // Faktura do kazdej platnosci wystawiana przez Stripe (numeracja i dane
    // sprzedawcy z ustawien konta). Wlaczane STRIPE_FAKTURY=1 po skonfigurowaniu
    // konta — do tego czasu klient dostaje paragon Stripe, jak dotad.
    if (process.env.STRIPE_FAKTURY === "1") {
      params.set("invoice_creation[enabled]", "true");
      params.set("tax_id_collection[enabled]", "true");
    }

    // Ten sam zakup (identyczne parametry) ponowiony po utracie odpowiedzi, podwójnym kliknięciu
    // albo z drugiej karty dostaje od Stripe tę samą sesję zamiast drugiej kasy (PŁ-01).
    const { ok, sesja: data } = await sesjaKasy(key, params, kluczIdempotencji("sprawa", params));

    if (!ok || !data.url) {
      console.error("Checkout: błąd Stripe", data.error?.message);
      return NextResponse.json({ error: KOMUNIKAT_STRIPE }, { status: 502 });
    }

    // Bez await: pomiar nie opóźnia przejścia do kasy.
    void wyslijZdarzenieLejka(
      "checkout_session_created", caseId, { planId, kwotaZl: nettoGr / 100 }, request.headers.get("x-real-ip"),
    );
    return NextResponse.json({ url: data.url });
  } catch (err) {
    console.error("Checkout error:", err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: "Wystąpił błąd serwera. Spróbuj ponownie." }, { status: 500 });
  }
}
