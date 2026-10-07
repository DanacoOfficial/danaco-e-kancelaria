import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { BASE_PLANS, PREMIUM_PLAN } from "@/data/plans";

export const runtime = "nodejs";

const VALID_CATEGORIES = [
  "pismo-sad", "umowa-podpis", "sprawa-umowa", "rozwod", "windykacja",
  "wyrok-odwolanie", "podejrzany", "praca", "firma", "inne",
] as const;

const CheckoutSchema = z.object({
  email: z.email(),
  category: z.enum(VALID_CATEGORIES),
  amount: z.number().int().min(100).max(200000), // 1 zł – 2 000 zł w groszach
  caseId: z.string().optional(),
  planId: z.string(),
  planName: z.string().max(100).optional(),
  newsletterOptIn: z.boolean().optional(),
});

function sanitize(str: string): string {
  return str.replace(/[<>"'&]/g, "");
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

    const { category, amount, caseId, planId, planName, newsletterOptIn } = parsed.data;
    const email = parsed.data.email.trim().toLowerCase();
    const safePlanName = sanitize(planName || "Analiza prawna");

    // ─── Cena pochodzi z cennika, nie z przegladarki ───────────────────────
    // Wczesniej kwota przychodzila z formularza i sprawdzany byl tylko przedzial
    // 1–2000 zl. Zadanie z planId najdrozszego pakietu i amount 100 kupowalo go
    // za zlotowke. Po usunieciu rabatu lojalnosciowego cena pakietu jest jedyna
    // dopuszczalna kwota — dodatkow i doplat za nadmiar stron nie ma.
    const pakiet = [...BASE_PLANS, PREMIUM_PLAN].find((p) => p.id === planId);
    if (!pakiet) {
      console.error("Checkout: nieznany planId", planId);
      return NextResponse.json(
        { error: "Nieznany pakiet. Odśwież stronę i wybierz pakiet ponownie." },
        { status: 400 }
      );
    }

    const oczekiwanaKwota = pakiet.price * 100;
    if (amount !== oczekiwanaKwota) {
      console.error(
        `Checkout: kwota niezgodna z cennikiem — pakiet ${pakiet.id}, przyslano ${amount}, oczekiwano ${oczekiwanaKwota}`
      );
      return NextResponse.json(
        { error: "Kwota nie zgadza się z cennikiem. Odśwież stronę i spróbuj ponownie." },
        { status: 409 }
      );
    }

    const finalAmount = oczekiwanaKwota;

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
      "line_items[0][price_data][product_data][name]": `${safePlanName} — e-kancelaria.app`,
      "line_items[0][price_data][product_data][description]": `Pakiet: ${safePlanName} | Kategoria: ${category}`,
      "line_items[0][quantity]": "1",
      success_url: `${origin}/wynik/${caseId || "{CHECKOUT_SESSION_ID}"}`,
      cancel_url: `${origin}/zgloszenie?cancelled=true`,
      customer_email: email,
      "metadata[category]": category,
      "metadata[caseId]": caseId || "",
      "metadata[planId]": pakiet.id,
      "metadata[serwis]": "e-kancelaria",
      "metadata[newsletterOptIn]": newsletterOptIn ? "true" : "false",
    });
    // Faktura do kazdej platnosci wystawiana przez Stripe (numeracja i dane
    // sprzedawcy z ustawien konta). Wlaczane STRIPE_FAKTURY=1 po skonfigurowaniu
    // konta — do tego czasu klient dostaje paragon Stripe, jak dotad.
    if (process.env.STRIPE_FAKTURY === "1") {
      params.set("invoice_creation[enabled]", "true");
      params.set("tax_id_collection[enabled]", "true");
    }

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/x-www-form-urlencoded",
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

    return NextResponse.json({ url: data.url });
  } catch (err) {
    console.error("Checkout error:", err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: "Wystąpił błąd serwera. Spróbuj ponownie." }, { status: 500 });
  }
}
