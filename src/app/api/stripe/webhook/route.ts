import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";
import { verifyStripeSignature } from "@/lib/stripe-signature";

export const runtime = "nodejs";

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

  let event: { type: string; data: { object: Record<string, unknown> } };
  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Nieprawidłowy JSON" }, { status: 400 });
  }

  const HANDLED_EVENTS = ["checkout.session.completed"];

  if (!HANDLED_EVENTS.includes(event.type)) {
    return NextResponse.json({ received: true, handled: false });
  }

  if (event.type === "checkout.session.completed") {
    // Przekaż do LexAI Worker z shared secret (z timeout i retry)
    const workerSecret = process.env.WORKER_SECRET;
    if (!workerSecret) {
      console.error("WORKER_SECRET is not configured");
      return NextResponse.json({ error: "Brak konfiguracji WORKER_SECRET" }, { status: 500 });
    }
    const workerUrl = process.env.WORKER_URL || "https://api.e-kancelaria.app";

    const MAX_RETRIES = 3;
    const TIMEOUT_MS = 10_000;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

        const payload = JSON.stringify(event);
        const timestamp = Math.floor(Date.now() / 1000).toString();
        const signature = createHmac("sha256", workerSecret)
          .update(`${timestamp}.${payload}`, "utf8")
          .digest("hex");

        const res = await fetch(`${workerUrl}/webhook`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Worker-Timestamp": timestamp,
            "X-Worker-Signature": signature,
          },
          body: payload,
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (res.ok) break;
        console.error(`Worker webhook error (attempt ${attempt}/${MAX_RETRIES}):`, res.status);
      } catch (err) {
        console.error(`Worker webhook fetch error (attempt ${attempt}/${MAX_RETRIES}):`, err);
      }

      if (attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, attempt * 1000));
      }
    }
  }

  return NextResponse.json({ received: true });
}
