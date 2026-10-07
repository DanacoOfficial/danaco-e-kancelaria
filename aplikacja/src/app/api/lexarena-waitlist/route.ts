import { NextRequest, NextResponse } from "next/server";
import { wyslijFormularz } from "@/lib/poczta";
import { z } from "zod/v4";

export const runtime = "nodejs";

const WaitlistSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.email(),
  role: z.string().min(1).max(60),
  caseType: z.string().max(40).optional().default(""),
  message: z.string().max(800).optional().default(""),
  interests: z.array(z.string().max(40)).min(1).max(10),
  consent: z.literal(true),
  website: z.string().max(0).optional(),
});

const ROLE_LABEL: Record<string, string> = {
  "osoba-prywatna": "Osoba prywatna — idzie sama do sądu",
  "klient-kancelarii": "Klient kancelarii — przygotowanie do przesłuchania",
  "prawnik-kancelaria": "Prawnik / kancelaria — narzędzie dla klientów",
  "dzial-prawny-firma": "Dział prawny w firmie",
  "dziennikarz-ngo": "Dziennikarz / NGO / instytucja",
  inne: "Inne",
};

const INTEREST_LABEL: Record<string, string> = {
  "beta-invite": "Zaproszenie do closed bety (Q2 2026)",
  "launch-notify": "Powiadomienie o starcie komercyjnym (Q3 2026)",
  "early-access-discount": "Early-access — 40% rabatu",
  "b2b-demo": "Demo B2B",
  "media-press": "Materiały prasowe",
};

const CASE_LABEL: Record<string, string> = {
  cywilna: "Cywilna",
  gospodarcza: "Gospodarcza",
  pracy: "Prawo pracy",
  rodzinna: "Rodzinna",
  konsumencka: "Konsumencka",
  administracyjna: "Administracyjna",
  nieustalone: "Jeszcze nie wie",
};

const WORKER_URL = process.env.WORKER_URL || "https://api.e-kancelaria.app";

/** Zapis adresu na liście oczekujących w Workerze: z niej bierze się rabat early-access przy zakupie. */
async function zapiszNaLiscie(email: string): Promise<void> {
  const sekret = process.env.WORKER_SECRET;
  if (!sekret) return;
  try {
    const res = await fetch(`${WORKER_URL}/internal/lexarena/lista`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Worker-Secret": sekret },
      body: JSON.stringify({ email, zrodlo: "formularz" }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("[lexarena-waitlist] zapis listy w Workerze:", res.status);
  } catch (e) {
    console.error("[lexarena-waitlist] Worker nieosiągalny:", e instanceof Error ? e.message : String(e));
  }
}

const RESEND_API = "https://api.resend.com/emails";
const WAITLIST_INBOX =
  process.env.LEXARENA_INBOX || process.env.MEDIA_INBOX || "support@e-kancelaria.app";
const FROM_DEFAULT = "e-kancelaria.app <no-reply@e-kancelaria.app>";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildInternalEmail(data: z.infer<typeof WaitlistSchema>): string {
  const interestsList = data.interests
    .map((id) => `<li>${escapeHtml(INTEREST_LABEL[id] || id)}</li>`)
    .join("");

  const rows: [string, string][] = [
    ["Imię i nazwisko", data.name],
    ["Email", data.email],
    ["Rola", ROLE_LABEL[data.role] || data.role],
    ["Typ sprawy", data.caseType ? CASE_LABEL[data.caseType] || data.caseType : "—"],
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
      <div style="font-size:12px;letter-spacing:0.1em;text-transform:uppercase;opacity:0.75;">LexArena · Waitlist</div>
      <div style="font-size:20px;font-weight:700;margin-top:4px;">Nowy zapis na listę oczekujących</div>
    </div>
    <div style="padding:20px 24px;">
      <table role="presentation" style="width:100%;border-collapse:collapse;font-size:14px;border:1px solid #e5e2dc;border-radius:8px;overflow:hidden;">
        ${rowsHtml}
      </table>

      <h3 style="font-size:14px;margin:20px 0 8px 0;color:#2d6b48;">Chce być informowany/a o:</h3>
      <ul style="margin:0;padding-left:20px;font-size:14px;color:#2b2b2b;">${interestsList}</ul>

      ${
        data.message
          ? `<h3 style="font-size:14px;margin:20px 0 8px 0;color:#2d6b48;">Uwagi</h3>
             <div style="padding:14px;background:#f7f6f1;border-radius:8px;border-left:3px solid #ae8a38;white-space:pre-wrap;font-size:14px;line-height:1.6;color:#2b2b2b;">${escapeHtml(data.message)}</div>`
          : ""
      }

      <p style="margin:24px 0 0 0;font-size:12px;color:#6e6e6e;">
        Zapis z <a href="https://e-kancelaria.app/lexarena" style="color:#2d6b48;">/lexarena</a> · ${escapeHtml(new Date().toISOString())}<br/>
        Odpowiedz bezpośrednio na ten email — trafi do <strong>${escapeHtml(data.email)}</strong>.
      </p>
    </div>
  </div>
</body>
</html>`;
}

function buildUserConfirmation(name: string): string {
  const firstName = name.split(" ")[0] || name;
  return `<!doctype html>
<html lang="pl">
<body style="margin:0;padding:24px;background:#f1efea;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#1a1a1a;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e5e2dc;border-radius:12px;overflow:hidden;">
    <div style="padding:28px 28px;background:#0c1f14;color:#eadbb0;">
      <div style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;opacity:0.75;">LexArena · Symulator Rozprawy AI</div>
      <div style="font-size:22px;font-weight:700;margin-top:6px;color:#ae8a38;">Dzięki, ${escapeHtml(firstName)} — jesteś na liście ✨</div>
    </div>
    <div style="padding:24px 28px;font-size:15px;line-height:1.65;color:#2b2b2b;">
      <p style="margin:0 0 14px 0;">Zapisaliśmy Cię na listę oczekujących na LexArena — pierwszy w Polsce symulator rozprawy AI.</p>

      <p style="margin:0 0 14px 0;"><strong>Co dalej:</strong></p>
      <ul style="margin:0 0 20px 0;padding-left:20px;">
        <li style="margin-bottom:6px;">Q2 2026 — uruchomimy <strong>closed betę</strong> dla wybranych osób z listy (w pierwszej kolejności użytkownicy z aktywnymi sprawami).</li>
        <li style="margin-bottom:6px;">Q3 2026 — komercyjny start + <strong>automatyczne 40% rabatu</strong> na pierwszą sesję dla osób z waitlist.</li>
        <li>Nie wysyłamy nic więcej — odzywamy się tylko gdy ruszamy.</li>
      </ul>

      <div style="padding:14px;border-left:3px solid #ae8a38;background:#f7f6f1;border-radius:6px;margin-bottom:20px;">
        <p style="margin:0;font-size:14px;color:#2b2b2b;">
          <strong>Tymczasem:</strong> sprawdź <a href="https://e-kancelaria.app/legal-atlas" style="color:#2d6b48;">Legal Atlas</a>
          (statystyki sądów) i <a href="https://e-kancelaria.app/precedensy" style="color:#2d6b48;">Bibliotekę Precedensów</a> —
          baza orzecznictwa, która zasili LexArenę.
        </p>
      </div>

      <p style="margin:0;font-size:13px;color:#6e6e6e;">
        Chcesz się wypisać? Napisz na <a href="mailto:support@e-kancelaria.app" style="color:#2d6b48;">support@e-kancelaria.app</a> — usuniemy Cię od razu.
      </p>
    </div>
    <div style="padding:16px 28px;background:#f7f6f1;border-top:1px solid #e5e2dc;font-size:11px;color:#888;">
      e-kancelaria.app · Danaco Holding Group · Powered by Danaco Core LexAI™
    </div>
  </div>
</body>
</html>`;
}

async function sendViaResend(
  apiKey: string,
  input: { to: string; subject: string; html: string; replyTo?: string },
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
  try {
    const body = await request.json();
    const parsed = WaitlistSchema.safeParse(body);

    if (!parsed.success) {
      console.error("LexArena waitlist validation failed:", parsed.error.issues);
      return NextResponse.json(
        { error: "Sprawdź poprawność pól formularza." },
        { status: 400 },
      );
    }

    if (parsed.data.website) {
      return NextResponse.json({ received: true });
    }

    const data = parsed.data;
    await zapiszNaLiscie(data.email);
    const apiKey = process.env.RESEND_API_KEY;

    if (!apiKey) {
      // Bez klucza Resend zapis trafiał tylko do dziennika serwera — lista
      // oczekujących nie powstawała. Teraz idzie mostem do zaplecza.
      const wynik = await wyslijFormularz(
        "lexarena-waitlist",
        `[LexArena] ${data.name} (${ROLE_LABEL[data.role] || data.role})`,
        {
          "Imię i nazwisko": data.name,
          "Email": data.email,
          "Rola": data.role,
          "Rodzaj sprawy": data.caseType,
          "Zainteresowania": Array.isArray(data.interests) ? data.interests.join(", ") : String(data.interests ?? "-"),
          "Wiadomość": data.message,
        },
      );
      if (!wynik.ok) {
        console.error("[lexarena-waitlist] wysyłka nieudana:", wynik.kod);
        return NextResponse.json(
          { error: "Nie udało się zapisać zgłoszenia. Spróbuj ponownie później." },
          { status: 502 },
        );
      }
      return NextResponse.json({ received: true, delivery: "most" });
    }

    // 1) Internal notification
    const internal = await sendViaResend(apiKey, {
      to: WAITLIST_INBOX,
      subject: `[LexArena waitlist] ${data.name} (${ROLE_LABEL[data.role] || data.role})`,
      html: buildInternalEmail(data),
      replyTo: data.email,
    });

    if (!internal.ok) {
      console.error("[lexarena-waitlist] Internal send failed:", internal.error);
      return NextResponse.json(
        {
          error:
            "Nie udało się zapisać. Napisz bezpośrednio na support@e-kancelaria.app z dopiskiem „LexArena waitlist”.",
        },
        { status: 502 },
      );
    }

    // 2) User confirmation — non-blocking (waitlist success even if user mail fails)
    sendViaResend(apiKey, {
      to: data.email,
      subject: "Jesteś na liście LexArena — pierwszy w Polsce symulator rozprawy AI",
      html: buildUserConfirmation(data.name),
    }).catch((e) => console.error("[lexarena-waitlist] User confirmation failed:", e));

    return NextResponse.json({ received: true, id: internal.id });
  } catch (err) {
    console.error(
      "[lexarena-waitlist] Unexpected:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      {
        error:
          "Błąd serwera. Napisz na support@e-kancelaria.app — dopiszemy Cię ręcznie do listy.",
      },
      { status: 500 },
    );
  }
}
