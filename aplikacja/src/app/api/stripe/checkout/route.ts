import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { BASE_PLANS, PREMIUM_PLAN, ADDONS } from "@/data/plans";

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
  planId: z.string(),
  planName: z.string().max(100).optional(),
  addons: z.array(z.string().max(40)).max(5).optional(),
  newsletterOptIn: z.boolean().optional(),
});

const WORKER_URL = process.env.WORKER_URL || "https://api.e-kancelaria.app";

/**
 * Stan sprawy w Workerze przed utworzeniem sesji. Płatność za sprawę nieistniejącą
 * albo już opłaconą kończyła się pieniędzmi bez analizy. Brak łączności z Workerem
 * nie blokuje sprzedaży — drugą płatność za tę samą sprawę wychwyci webhook.
 */
async function stanSprawy(caseId: string, ip: string | null): Promise<string | null | "nieosiagalny"> {
  const naglowki: Record<string, string> = {};
  if (ip && process.env.WORKER_SECRET) {
    naglowki["X-Klient-IP"] = ip;
    naglowki["X-Worker-Secret"] = process.env.WORKER_SECRET;
  }
  try {
    const res = await fetch(`${WORKER_URL}/cases/${caseId}`, {
      headers: naglowki,
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 404) return null;
    if (!res.ok) return "nieosiagalny";
    const d = (await res.json()) as { status?: string };
    return d.status ?? "nieosiagalny";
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

    const { category, amount, caseId, planId, newsletterOptIn } = parsed.data;
    const email = parsed.data.email.trim().toLowerCase();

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

    // Dodatek musi istnieć w cenniku i być dozwolony dla pakietu; jego cena wchodzi do kwoty.
    const dodatki = [...new Set(parsed.data.addons ?? [])];
    const wybraneDodatki = dodatki.map((id) => ADDONS.find((a) => a.id === id));
    if (wybraneDodatki.some((a) => !a || !pakiet.addonsAllowed.includes(a.id))) {
      return NextResponse.json(
        { error: "Wybrany dodatek nie jest dostępny dla tego pakietu. Odśwież stronę i wybierz ponownie." },
        { status: 400 }
      );
    }
    const cenaDodatkow = wybraneDodatki.reduce((suma, a) => suma + (a?.price ?? 0), 0);

    const oczekiwanaKwota = (pakiet.price + cenaDodatkow) * 100;
    if (amount !== oczekiwanaKwota) {
      console.error(
        `Checkout: kwota niezgodna z cennikiem — pakiet ${pakiet.id}, przyslano ${amount}, oczekiwano ${oczekiwanaKwota}`
      );
      return NextResponse.json(
        { error: "Kwota nie zgadza się z cennikiem. Odśwież stronę i spróbuj ponownie." },
        { status: 409 }
      );
    }

    const stan = await stanSprawy(caseId, request.headers.get("x-real-ip"));
    if (stan === null) {
      return NextResponse.json(
        { error: "Nie znaleziono zgłoszenia. Wróć do formularza i spróbuj ponownie." },
        { status: 404 }
      );
    }
    if (stan !== "pending" && stan !== "nieosiagalny") {
      return NextResponse.json(
        { error: "To zgłoszenie zostało już opłacone. Wynik znajdziesz na stronie sprawy." },
        { status: 409 }
      );
    }

    const finalAmount = oczekiwanaKwota;
    const nazwaPozycji = [pakiet.name, ...wybraneDodatki.map((a) => a?.name ?? "")].join(" + ");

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
      "metadata[planId]": pakiet.id,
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
