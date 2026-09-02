import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";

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
  planId: z.string().optional(),
  planName: z.string().max(100).optional(),
  newsletterOptIn: z.boolean().optional(),
});

async function fetchLoyaltyDiscount(
  email: string,
  baseAmount: number
): Promise<{ finalAmount: number; discountGrosze: number; tier: string | null } | null> {
  const workerUrl = process.env.WORKER_URL || "https://api.e-kancelaria.app";
  const secret = process.env.WORKER_SECRET;
  if (!secret) return null;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5_000);
    const res = await fetch(`${workerUrl}/internal/loyalty-discount`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Worker-Secret": secret,
      },
      body: JSON.stringify({ email, baseAmount }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!res.ok) return null;
    return (await res.json()) as { finalAmount: number; discountGrosze: number; tier: string | null };
  } catch {
    return null;
  }
}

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

    // ─── Oblicz zniżkę lojalnościową (autorytatywnie po stronie Workera) ───
    const loyalty = await fetchLoyaltyDiscount(email, amount);
    const finalAmount = loyalty?.finalAmount ?? amount;
    const discountGrosze = loyalty?.discountGrosze ?? 0;
    const loyaltyTier = loyalty?.tier ?? "none";

    // Jeśli zniżka 100% i finalAmount===0 → nie można utworzyć Stripe session (min 100)
    // W takim przypadku powinniśmy wygenerować magic link "signup-verify" i webhook-equivalent
    // ale to edge case rzadki; na MVP odrzucamy i wymagamy pakietu o wartości > 0 po zniżce
    if (finalAmount < 100) {
      return NextResponse.json(
        { error: "Kwota do zapłaty po rabacie jest mniejsza niż 1 zł. Skontaktuj się z obsługą." },
        { status: 400 }
      );
    }

    const origin = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";

    const discountSuffix = loyaltyTier !== "none" && discountGrosze > 0
      ? ` (rabat lojalnościowy: −${(discountGrosze / 100).toFixed(2)} zł)`
      : "";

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
      "line_items[0][price_data][product_data][description]": `Pakiet: ${safePlanName} | Kategoria: ${category}${discountSuffix}`,
      "line_items[0][quantity]": "1",
      success_url: `${origin}/wynik/${caseId || "{CHECKOUT_SESSION_ID}"}`,
      cancel_url: `${origin}/zgloszenie?cancelled=true`,
      customer_email: email,
      "metadata[category]": category,
      "metadata[caseId]": caseId || "",
      "metadata[planId]": planId || "basic",
      "metadata[newsletterOptIn]": newsletterOptIn ? "true" : "false",
      "metadata[loyaltyTier]": loyaltyTier,
      "metadata[loyaltyDiscountGrosze]": String(discountGrosze),
      "metadata[baseAmountGrosze]": String(amount),
    });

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
