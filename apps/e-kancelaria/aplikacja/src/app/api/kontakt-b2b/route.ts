// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";
import { wyslijFormularz } from "@/lib/poczta";
import { z } from "zod/v4";

export const runtime = "nodejs";

const ContactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.email(),
  company: z.string().min(2).max(200),
  phone: z.string().max(30).optional(),
  type: z.enum(["firma", "kancelaria"]),
  message: z.string().min(10).max(2000),
  // Pułapka na boty: wypełnione pole daje udany wynik bez wysyłki (max(0) zwracało botom 400).
  website: z.string().max(500).optional(),
});

/** Skrzynka obsługująca dany rodzaj zapytania (kancelarie i firmy mają osobne adresy). */
function adresKontaktuDla(type: "firma" | "kancelaria"): string {
  return type === "kancelaria" ? "kancelarie@e-kancelaria.app" : "b2b@e-kancelaria.app";
}

function adresKontaktuZCiala(body: unknown): string {
  const type = (body as { type?: unknown } | null)?.type;
  return adresKontaktuDla(type === "kancelaria" ? "kancelaria" : "firma");
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Sprawdź poprawność pól formularza." }, { status: 400 });
  }
  try {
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
    const adresKontaktu = adresKontaktuDla(type);

    // Zgłoszenie idzie proxy do zaplecza, które nadaje pocztę. Wcześniej
    // trafiało wyłącznie do dziennika serwera — nadawca widział potwierdzenie,
    // a wiadomość nie docierała do nikogo.
    const wynik = await wyslijFormularz(
      "kontakt-b2b",
      `Zapytanie B2B (${type}) — ${company}`,
      {
        "Imię i nazwisko": name,
        "Email": email,
        "Firma": company,
        "Telefon": phone || "-",
        "Rodzaj zapytania": type,
        "Wiadomość": message,
      },
    );
    if (!wynik.ok) {
      console.error("[kontakt-b2b] wysyłka nieudana:", wynik.kod);
      return NextResponse.json(
        { error: `Nie udało się wysłać wiadomości. Napisz na ${adresKontaktu}` },
        { status: 502 },
      );
    }
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("B2B contact error:", err instanceof Error ? err.message : String(err));
    return NextResponse.json(
      { error: `Wystąpił błąd serwera. Spróbuj ponownie lub napisz na ${adresKontaktuZCiala(body)}` },
      { status: 500 }
    );
  }
}
