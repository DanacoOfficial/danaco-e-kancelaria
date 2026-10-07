import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { kwotaZamowienia, nazwaZamowienia } from "@/lib/pricing";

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
  addons: z.array(z.string().max(40)).max(5).optional(),
  newsletterOptIn: z.boolean().optional(),
});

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

    const { category, amount, caseId, planId, newsletterOptIn } = parsed.data;
    const email = parsed.data.email.trim().toLowerCase();
    const dodatki = [...new Set(parsed.data.addons ?? [])];

    // ─── Cena pochodzi z cennika, nie z przegladarki ───────────────────────
    // Wczesniej kwota przychodzila z formularza i sprawdzany byl tylko przedzial
    // 1–2000 zl. Zadanie z planId najdrozszego pakietu i amount 100 kupowalo go
    // za zlotowke. Po usunieciu rabatu lojalnosciowego cena pakietu jest jedyna
    // dopuszczalna kwota — dodatkow i doplat za nadmiar stron nie ma.
    // Pakiet z dodatkami dozwolonymi dla pakietu albo produkt dokupiony po wyniku (od 07.10.2026).
    const oczekiwanaKwota = kwotaZamowienia(planId, dodatki);
    if (oczekiwanaKwota === null) {
      console.error("Checkout: pakiet albo dodatek spoza cennika", planId, dodatki.join(","));
      return NextResponse.json(
        { error: "Nieznany pakiet. Odśwież stronę i wybierz pakiet ponownie." },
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
      "line_items[0][price_data][product_data][description]": `Pakiet: ${nazwaPozycji} | Kategoria: ${category}`,
      "line_items[0][quantity]": "1",
      success_url: `${origin}/wynik/${caseId || "{CHECKOUT_SESSION_ID}"}`,
      cancel_url: `${origin}/zgloszenie?cancelled=true`,
      customer_email: email,
      "metadata[category]": category,
      "metadata[caseId]": caseId || "",
      "metadata[planId]": planId,
      "metadata[addons]": dodatki.join(","),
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
