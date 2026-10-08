import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { kluczIdempotencji } from "../idempotencja";
import { kwotaZamowienia, nazwaZamowienia } from "@/lib/pricing";
import { PRODUKTY_DOKUPIENIA } from "@/data/plans";
import { wyslijZdarzenieLejka } from "@/lib/lejek-serwer";

export const runtime = "nodejs";

const VALID_CATEGORIES = [
  "pismo-sad", "umowa-podpis", "sprawa-umowa", "rozwod", "windykacja",
  "wyrok-odwolanie", "podejrzany", "praca", "firma", "inne",
] as const;

const CheckoutSchema = z.object({
  email: z.email(),
  category: z.enum(VALID_CATEGORIES),
  amount: z.number().int().min(100).max(200000), // 1 zł – 2 000 zł w groszach
  caseId: z.uuid(),
  accessToken: z.string().regex(/^[0-9a-f]{64}$/i),
  planId: z.string(),
  planName: z.string().max(100).optional(),
  addons: z.array(z.string().max(40)).max(5).optional(),
  newsletterOptIn: z.boolean().optional(),
});

const WORKER_URL = process.env.WORKER_URL || "https://api.e-kancelaria.app";

/**
 * Worker weryfikuje access token i e-mail z rekordem sprawy, a następnie zwraca
 * wyłącznie minimalny stan potrzebny do sprawdzenia właściwego rodzaju zakupu.
 */
async function stanSprawy(
  caseId: string, email: string, accessToken: string, ip: string | null,
): Promise<{ status: string; dokupienie: string | null } | null | "nieosiagalny"> {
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
    const d = (await res.json()) as { ok?: boolean; status?: string; dokupienie?: string | null };
    if (d.ok !== true) return null;
    return d.status ? { status: d.status, dokupienie: d.dokupienie ?? null } : "nieosiagalny";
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

    // ─── Cena pochodzi z cennika, nie z przegladarki ───────────────────────
    // Wczesniej kwota przychodzila z formularza i sprawdzany byl tylko przedzial
    // 1–2000 zl. Zadanie z planId najdrozszego pakietu i amount 100 kupowalo go
    // za zlotowke. Po usunieciu rabatu lojalnosciowego cena pakietu jest jedyna
    // dopuszczalna kwota — dodatkow i doplat za nadmiar stron nie ma.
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
    const oczekiwanaKwota = kwotaZamowienia(planId, dodatki);
    if (oczekiwanaKwota === null) {
      console.error("Checkout: pakiet albo dodatek spoza cennika", planId, dodatki.join(","));
      return NextResponse.json(
        { error: "Wybrany pakiet albo dodatek nie jest dostępny. Odśwież stronę i wybierz ponownie." },
        { status: 400 }
      );
    }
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
    if (stan.status !== "pending") {
      return NextResponse.json(
        { error: "To zgłoszenie zostało już opłacone. Wynik znajdziesz na stronie sprawy." },
        { status: 409 }
      );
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
      "line_items[0][price_data][currency]": "pln",
      "line_items[0][price_data][unit_amount]": String(finalAmount),
      "line_items[0][price_data][product_data][name]": `${nazwaPozycji} — e-kancelaria.app`,
      "line_items[0][price_data][product_data][description]": `Analiza prawna online, sprawa ${caseId.slice(0, 8)}`,
      "line_items[0][quantity]": "1",
      success_url: `${origin}/wynik/${caseId}`,
      cancel_url: `${origin}/zgloszenie?cancelled=true`,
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
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": kluczIdempotencji("sprawa", params),
      },
      body: params.toString(),
    });

    const data = await res.json() as { url?: string; error?: { message: string } };

    if (!res.ok || !data.url) {
      return NextResponse.json(
        { error: data.error?.message || "Stripe error" },
        { status: 500 }
      );
    }

    // Bez await: pomiar nie opóźnia przejścia do kasy.
    void wyslijZdarzenieLejka(
      "checkout_session_created", caseId, { planId, kwotaZl: finalAmount / 100 }, request.headers.get("x-real-ip"),
    );
    return NextResponse.json({ url: data.url });
  } catch (err) {
    console.error("Checkout error:", err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: "Wystąpił błąd serwera. Spróbuj ponownie." }, { status: 500 });
  }
}
