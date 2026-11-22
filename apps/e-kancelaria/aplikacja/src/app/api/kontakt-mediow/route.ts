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
  redakcja: z.string().min(2).max(200),
  stanowisko: z.string().max(100).optional().default(""),
  phone: z.string().max(30).optional().default(""),
  deadline: z.string().max(80).optional().default(""),
  tematyka: z.string().min(1).max(60),
  temat: z.string().min(3).max(150),
  message: z.string().min(20).max(3000),
  zakres: z.array(z.string().max(60)).max(20).optional().default([]),
  consent: z.literal(true),
  // Pułapka na boty: wypełnione pole daje udany wynik bez wysyłki (max(0) zwracało botom 400).
  website: z.string().max(500).optional(),
});

const TEMATYKI_LABEL: Record<string, string> = {
  "wywiad-zalozyciel": "Wywiad z założycielem / CEO",
  "komentarz-ekspercki": "Komentarz ekspercki do artykułu",
  "zapytanie-prasowe": "Zapytanie prasowe (deadline)",
  "materialy-prasowe": "Materiały prasowe (logo, zdjęcia)",
  "ai-legal-tech": "Materiał o legal-tech w Polsce",
  "legal-atlas-dane": "Legal Atlas — pytanie o metodę i dane źródłowe",
  "case-study": "Case study / historia klienta",
  "webinar-konferencja": "Webinar / konferencja / panel ekspercki",
  "publikacja-sponsorowana": "Publikacja sponsorowana / artykuł native",
  "raport-branzowy": "Raport branżowy / white paper",
  podcast: "Podcast / rozmowa audio-wideo",
  inne: "Inne",
};

const ZAKRES_LABEL: Record<string, string> = {
  "press-kit": "Press kit (logo, zdjęcia, fact sheet)",
  "rzecznik-kontakt": "Kontakt do rzecznika prasowego",
  "wypowiedz-do-publikacji": "Wypowiedź / cytat do publikacji",
  "dane-statystyczne": "Dane o rynku legal-tech",
  "demo-platformy": "Demo platformy dla redakcji",
  "akredytacja-wydarzenia": "Akredytacja na wydarzenie branżowe",
  "newsletter-prasowy": "Newsletter prasowy",
};

const RESEND_API = "https://api.resend.com/emails";
const MEDIA_INBOX = process.env.MEDIA_INBOX || "support@e-kancelaria.app";
const FROM_DEFAULT = "e-kancelaria.app <no-reply@e-kancelaria.app>";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildEmailHtml(data: z.infer<typeof ContactSchema>): string {
  const tematykaLabel = TEMATYKI_LABEL[data.tematyka] || data.tematyka;
  const zakresList = (data.zakres || [])
    .map((id) => `<li>${escapeHtml(ZAKRES_LABEL[id] || id)}</li>`)
    .join("");

  const rows: [string, string][] = [
    ["Imię i nazwisko", data.name],
    ["Redakcja", data.redakcja],
    ["Stanowisko", data.stanowisko || "—"],
    ["Email", data.email],
    ["Telefon", data.phone || "—"],
    ["Deadline", data.deadline || "—"],
    ["Główna tematyka", tematykaLabel],
    ["Temat", data.temat],
  ];

  const rowsHtml = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:8px 12px;background:#f7f6f1;width:180px;font-weight:600;color:#2b2b2b;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:8px 12px;color:#1a1a1a;">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="pl">
<body style="margin:0;padding:24px;background:#f1efea;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#1a1a1a;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e5e2dc;border-radius:12px;overflow:hidden;">
    <div style="padding:20px 24px;background:#0c1f14;color:#eadbb0;">
      <div style="font-size:12px;letter-spacing:0.1em;text-transform:uppercase;opacity:0.75;">e-kancelaria.app · Strefa dla mediów</div>
      <div style="font-size:20px;font-weight:700;margin-top:4px;">Nowe zapytanie prasowe</div>
    </div>
    <div style="padding:20px 24px;">
      <table role="presentation" style="width:100%;border-collapse:collapse;font-size:14px;border:1px solid #e5e2dc;border-radius:8px;overflow:hidden;">
        ${rowsHtml}
      </table>

      ${
        zakresList
          ? `<h3 style="font-size:14px;margin:20px 0 8px 0;color:#2d6b48;">Zakres zapytania</h3>
             <ul style="margin:0;padding-left:20px;font-size:14px;color:#2b2b2b;">${zakresList}</ul>`
          : ""
      }

      <h3 style="font-size:14px;margin:20px 0 8px 0;color:#2d6b48;">Treść wiadomości</h3>
      <div style="padding:14px;background:#f7f6f1;border-radius:8px;border-left:3px solid #ae8a38;white-space:pre-wrap;font-size:14px;line-height:1.6;color:#2b2b2b;">${escapeHtml(data.message)}</div>

      <p style="margin:24px 0 0 0;font-size:12px;color:#6e6e6e;">
        Odpowiedz bezpośrednio na ten email — trafi do <strong>${escapeHtml(data.email)}</strong>.<br/>
        Wysłane z formularza <a href="https://e-kancelaria.app/dla-mediow" style="color:#2d6b48;">/dla-mediow</a> · ${escapeHtml(new Date().toISOString())}
      </p>
    </div>
  </div>
</body>
</html>`;
}

async function sendViaResend(
  apiKey: string,
  input: { to: string; subject: string; html: string; replyTo: string },
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    const resp = await fetch(RESEND_API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_DEFAULT,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        reply_to: input.replyTo,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!resp.ok) {
      const text = await resp.text();
      return { ok: false, error: `Resend ${resp.status}: ${text.slice(0, 300)}` };
    }
    const data = (await resp.json()) as { id: string };
    return { ok: true, id: data.id };
  } catch (e) {
    return { ok: false, error: `Resend fetch failed: ${(e as Error).message}` };
  }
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
      console.error("Media contact validation failed:", parsed.error.issues);
      return NextResponse.json(
        { error: "Sprawdź poprawność pól formularza." },
        { status: 400 },
      );
    }

    // Honeypot — jeśli wypełniony, bot
    if (parsed.data.website) {
      return NextResponse.json({ received: true });
    }

    const data = parsed.data;
    const subject = `[Media · ${TEMATYKI_LABEL[data.tematyka] || data.tematyka}] ${data.temat}`;
    const html = buildEmailHtml(data);

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      // Bez klucza Resend zapytanie trafiało wyłącznie do dziennika serwera —
      // dziennikarz widział potwierdzenie, a wiadomość nie docierała. Teraz
      // idzie proxy do zaplecza, które nadaje pocztę.
      // Te same pola co w wiadomości Resend: wcześniej ginęły stanowisko, telefon i temat.
      const wynik = await wyslijFormularz("kontakt-mediow", subject, {
        "Imię i nazwisko": data.name,
        "Redakcja": data.redakcja,
        "Stanowisko": data.stanowisko || "-",
        "Email": data.email,
        "Telefon": data.phone || "-",
        "Termin publikacji": data.deadline || "-",
        "Tematyka": TEMATYKI_LABEL[data.tematyka] || data.tematyka,
        "Temat": data.temat,
        "Zakres": data.zakres.length ? data.zakres.map((id) => ZAKRES_LABEL[id] || id).join(", ") : "-",
        "Wiadomość": data.message,
      });
      if (!wynik.ok) {
        console.error("[kontakt-mediow] wysyłka nieudana:", wynik.kod);
        return NextResponse.json(
          { error: "Nie udało się wysłać zapytania. Napisz na media@e-kancelaria.app" },
          { status: 502 },
        );
      }
      return NextResponse.json({ received: true, delivery: "proxy" });
    }

    const result = await sendViaResend(apiKey, {
      to: MEDIA_INBOX,
      subject,
      html,
      replyTo: data.email,
    });

    if (!result.ok) {
      console.error("[kontakt-mediow] Resend error:", result.error);
      return NextResponse.json(
        {
          error:
            "Nie udało się wysłać wiadomości. Spróbuj ponownie lub napisz bezpośrednio na support@e-kancelaria.app.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ received: true, id: result.id });
  } catch (err) {
    console.error("[kontakt-mediow] Unexpected error:", err instanceof Error ? err.message : String(err));
    return NextResponse.json(
      {
        error:
          "Wystąpił błąd serwera. Napisz bezpośrednio na support@e-kancelaria.app — odpowiemy w ciągu 24h.",
      },
      { status: 500 },
    );
  }
}
