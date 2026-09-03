import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";

export const runtime = "nodejs";

const ContactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.email(),
  company: z.string().min(2).max(200),
  phone: z.string().max(30).optional(),
  type: z.enum(["firma", "kancelaria"]),
  message: z.string().min(10).max(2000),
  // Honeypot — pole które powinno być puste (boty je wypełnią)
  website: z.string().max(0).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = ContactSchema.safeParse(body);

    if (!parsed.success) {
      console.error("B2B contact validation failed:", parsed.error.issues);
      return NextResponse.json(
        { error: "Sprawdź poprawność pól formularza." },
        { status: 400 }
      );
    }

    // Jeśli honeypot wypełniony — bot, udajemy sukces ale ignorujemy
    if (parsed.data.website) {
      return NextResponse.json({ received: true });
    }

    const { name, email, company, phone, type, message } = parsed.data;

    // Log do serwera — gdy backend email będzie gotowy, zastąpić wysyłką
    console.log("B2B contact request:", {
      name,
      email,
      company,
      phone: phone || "-",
      type,
      message: message.slice(0, 100) + (message.length > 100 ? "..." : ""),
      timestamp: new Date().toISOString(),
    });

    // TODO: Gdy będzie backend email (np. Resend, Postmark), wyślij:
    // - email do support@e-kancelaria.app lub kancelarie@/b2b@ w zależności od type
    // - email potwierdzający do klienta

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("B2B contact error:", err instanceof Error ? err.message : String(err));
    return NextResponse.json(
      { error: "Wystąpił błąd serwera. Spróbuj ponownie lub napisz na b2b@e-kancelaria.app" },
      { status: 500 }
    );
  }
}
