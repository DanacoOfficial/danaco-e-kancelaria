/**
 * Email templates — HTML dla magic linków, powitań, notyfikacji loyalty.
 * Style inline — klienci pocztowi (Gmail/Outlook) często ignorują <style>.
 */

const BRAND_PRIMARY = "#2d6b48";
const BRAND_GOLD = "#ae8a38";
const BG = "#f3f1eb";
const TEXT = "#1a1a1a";
const TEXT_MUTED = "#6b6b6b";

interface LayoutInput {
  preheader?: string;
  title: string;
  body: string;
  ctaLabel?: string;
  ctaHref?: string;
  footerNote?: string;
}

function layout({ preheader, title, body, ctaLabel, ctaHref, footerNote }: LayoutInput): string {
  return `<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="margin:0;padding:0;background:${BG};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:${TEXT};line-height:1.55;">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;">${preheader}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:32px 16px;">
  <tr><td align="center">
    <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
      <tr><td style="background:${BRAND_PRIMARY};padding:20px 32px;">
        <div style="font-size:20px;font-weight:700;color:#fff;">e-kancelaria<span style="color:${BRAND_GOLD};">.app</span></div>
      </td></tr>
      <tr><td style="padding:32px;">
        <h1 style="margin:0 0 16px;font-size:24px;font-weight:700;color:${TEXT};">${title}</h1>
        <div style="font-size:15px;color:${TEXT};">${body}</div>
        ${ctaLabel && ctaHref ? `
        <div style="margin:28px 0 12px;">
          <a href="${ctaHref}" style="display:inline-block;padding:14px 28px;background:${BRAND_PRIMARY};color:#fff;text-decoration:none;font-weight:600;border-radius:10px;">${ctaLabel}</a>
        </div>
        <p style="font-size:13px;color:${TEXT_MUTED};margin:8px 0 0;">Albo skopiuj i wklej w przeglądarce:<br><a href="${ctaHref}" style="color:${BRAND_PRIMARY};word-break:break-all;">${ctaHref}</a></p>
        ` : ""}
      </td></tr>
      <tr><td style="padding:20px 32px;background:#faf9f5;border-top:1px solid #e8e5dc;font-size:12px;color:${TEXT_MUTED};">
        ${footerNote || ""}
        <p style="margin:8px 0 0;">e-kancelaria.app · Kancelaria pomocy prawnej online · Dostępne 24/7</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

// ─── WYNIK ANALIZY ─────────────────────────────────────────────────────

function esc(tekst: string): string {
  return tekst.replace(/[&<>"']/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[z] as string));
}

export function templateWynikGotowy(email: string, link: string, linkDokupienia?: string): { subject: string; html: string } {
  const dokupienie = linkDokupienia ? `
<p style="margin-top:20px;"><strong>Rozbudowa analizy · 149 zł</strong> — nowy dokument lub zmiana okoliczności: platforma aktualizuje wnioski bez zamawiania pełnej analizy od nowa. Tym samym odsyłaczem dodasz też rozszerzenie Lex Boost lub Lex Boost+ dostępne dla Twojego pakietu.</p>
<p><a href="${linkDokupienia}" style="color:${BRAND_PRIMARY};font-weight:600;">Rozbuduj analizę lub dodaj rozszerzenie</a></p>` : "";
  return {
    subject: "Twoja analiza jest gotowa — e-kancelaria.app",
    html: layout({
      preheader: "Wynik analizy czeka na Ciebie.",
      title: "Analiza gotowa",
      body: `<p>Zakończyliśmy analizę Twojej sprawy. Wynik znajdziesz pod poniższym odsyłaczem — jest dostępny także po zalogowaniu w sekcji „Moje sprawy”.</p>
<p style="font-size:13px;color:${TEXT_MUTED};">Odsyłacz otwiera wynik bez logowania, dlatego nie przekazuj go dalej. Wiadomość wysłana na adres ${email}.</p>${dokupienie}`,
      ctaLabel: "Otwórz wynik analizy",
      ctaHref: link,
      footerNote: "Analizę przygotował system oparty na sztucznej inteligencji. Nie zastępuje ona porady adwokata ani radcy prawnego.",
    }),
  };
}

export function templateZmianaEmail(email: string, link: string): { subject: string; html: string } {
  return {
    subject: "Potwierdź nowy adres e-mail — e-kancelaria.app",
    html: layout({
      preheader: "Potwierdź zmianę adresu konta.",
      title: "Nowy adres e-mail konta",
      body: `<p>Ktoś poprosił o zmianę adresu konta w e-kancelaria.app na <strong>${email}</strong>. Jeśli to Ty, potwierdź zmianę przyciskiem poniżej — odsyłacz jest ważny 30 minut.</p>
<p style="font-size:13px;color:${TEXT_MUTED};">Jeśli ta zmiana nie była zamawiana, zignoruj tę wiadomość — adres konta pozostanie bez zmian.</p>`,
      ctaLabel: "Potwierdzam nowy adres",
      ctaHref: link,
    }),
  };
}

// ─── KONSULTACJA EKSPERCKA ─────────────────────────────────────────────

export function templateKonsultacjaKlient(email: string, link: string): { subject: string; html: string } {
  return {
    subject: "Konsultacja ekspercka opłacona — umów termin — e-kancelaria.app",
    html: layout({
      preheader: "Wybierz termin i formę konsultacji.",
      title: "Konsultacja ekspercka",
      body: `<p>Dziękujemy za zamówienie konsultacji eksperckiej. Potwierdzimy dostępność eksperta w ciągu 2 godzin.</p>
<p>Pod poniższym odsyłaczem zaproponujesz dogodne terminy i formę konsultacji. Pełna analiza w zakresie Pakietu Sprawy jest już w przygotowaniu — wynik otrzymasz osobną wiadomością; ekspert zweryfikuje go i rozszerzy. Pisemna konsultacja: odpowiedź w 24 godziny od kompletu materiałów; dodatkowe pytania możesz zadawać przez 7 dni.</p>
<p style="font-size:13px;color:${TEXT_MUTED};">Wiadomość wysłana na adres ${esc(email)}. Odsyłacz otwiera Twoją sprawę — nie przekazuj go dalej.</p>`,
      ctaLabel: "Umów termin konsultacji",
      ctaHref: link,
    }),
  };
}

export function templateKonsultacjaOperator(d: { sprawa: string; email: string; kategoria: string; zdarzenie: string }): { subject: string; html: string } {
  return {
    subject: `[Konsultacja ekspercka] ${d.zdarzenie.slice(0, 90)}`,
    html: layout({
      title: "Konsultacja ekspercka",
      body: `<p>${esc(d.zdarzenie)}</p>
<ul><li>Sprawa: ${esc(d.sprawa)}</li><li>Klient: ${esc(d.email)}</li>${d.kategoria ? `<li>Kategoria: ${esc(d.kategoria)}</li>` : ""}</ul>
<p style="font-size:13px;color:${TEXT_MUTED};">Decyzje: POST /internal/konsultacje/${esc(d.sprawa)} z nagłówkiem X-Worker-Secret i akcją potwierdz, ustal_termin (pole termin) albo zakoncz. Wykaz: GET /internal/konsultacje.</p>`,
    }),
  };
}

const FORMA_OPIS: Record<string, string> = { pisemna: "pisemna", telefon: "telefoniczna", wideo: "wideorozmowa" };

export function templateKonsultacjaTermin(email: string, termin: string, forma: string, uwagi: string): { subject: string; html: string } {
  const data = new Date(termin);
  const kiedy = Number.isNaN(data.getTime()) ? termin : data.toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", dateStyle: "full", timeStyle: "short" });
  return {
    subject: "Termin konsultacji eksperckiej potwierdzony — e-kancelaria.app",
    html: layout({
      preheader: "Potwierdzenie terminu konsultacji.",
      title: "Termin konsultacji potwierdzony",
      body: `<p>Termin Twojej konsultacji eksperckiej: <strong>${esc(kiedy)}</strong>, forma: <strong>${esc(FORMA_OPIS[forma] ?? forma)}</strong>.</p>
${uwagi ? `<p>${esc(uwagi)}</p>` : ""}
<p style="font-size:13px;color:${TEXT_MUTED};">Wiadomość wysłana na adres ${esc(email)}. W razie zmiany planów odpowiedz na tę wiadomość.</p>`,
    }),
  };
}

// ─── MAGIC LINKS ───────────────────────────────────────────────────────

export function templateDemoVerify(email: string, link: string): { subject: string; html: string } {
  return {
    subject: "Potwierdź email i rozpocznij darmową analizę prawną",
    html: layout({
      preheader: "Kliknij aby potwierdzić email i uruchomić analizę demo.",
      title: "Jeden klik dzieli Cię od darmowej analizy",
      body: `<p>Cześć!</p>
<p>Dziękujemy za zainteresowanie darmowym demo e-kancelaria.app. Kliknij poniższy przycisk, aby potwierdzić adres email <strong>${email}</strong> i rozpocząć analizę swojej sprawy.</p>
<p>Link jest ważny przez <strong>15 minut</strong> i działa tylko raz.</p>`,
      ctaLabel: "Potwierdź email i rozpocznij analizę",
      ctaHref: link,
      footerNote: "Ten email został wysłany, ponieważ ktoś (prawdopodobnie Ty) podał ten adres na e-kancelaria.app. Jeśli to nie Ty — zignoruj wiadomość.",
    }),
  };
}

export function templateLoginLink(email: string, link: string): { subject: string; html: string } {
  return {
    subject: "Twój link logowania do e-kancelaria.app",
    html: layout({
      preheader: "Zaloguj się jednym klikiem.",
      title: "Zaloguj się jednym klikiem",
      body: `<p>Ktoś (prawdopodobnie Ty) poprosił o link logowania dla adresu <strong>${email}</strong>.</p>
<p>Kliknij poniżej, aby zalogować się do panelu e-kancelaria.app. Link jest ważny przez <strong>30 minut</strong>.</p>`,
      ctaLabel: "Zaloguj się",
      ctaHref: link,
      footerNote: "Nie prosiłeś o logowanie? Zignoruj ten email — nikt nie uzyska dostępu bez tego kliku.",
    }),
  };
}

export function templateSignupVerify(email: string, link: string): { subject: string; html: string } {
  return {
    subject: "Potwierdź email i odbierz dostęp do panelu e-kancelaria.app",
    html: layout({
      preheader: "Kliknij aby aktywować konto i zobaczyć panel ze sprawami.",
      title: "Witaj w e-kancelaria.app",
      body: `<p>Dziękujemy za zakup analizy prawnej!</p>
<p>Potwierdź swój adres <strong>${email}</strong>, aby uzyskać dostęp do panelu klienta — zobaczysz tam historię analiz, pobierzesz pisma, sprawdzisz postęp programu lojalnościowego.</p>
<p>Link ważny przez <strong>24 godziny</strong>.</p>`,
      ctaLabel: "Aktywuj konto",
      ctaHref: link,
      footerNote: "Analizę sprawy otrzymasz osobnym emailem w ciągu ~15 minut.",
    }),
  };
}

export function templateAbandonmentRecovery(
  email: string,
  resumeUrl: string,
  caseLabel?: string,
): { subject: string; html: string } {
  const subjectSuffix = caseLabel ? ` (${caseLabel})` : "";
  return {
    subject: `Wróć do swojego zgłoszenia${subjectSuffix} — masz je w 2 klikach`,
    html: layout({
      preheader: "Zapisaliśmy Twoje odpowiedzi — możesz dokończyć w kilka minut.",
      title: "Twoje zgłoszenie wciąż czeka",
      body: `<p>Cześć,</p>
<p>Zgłoszenie sprawy ${caseLabel ? `o ${caseLabel}` : "prawnej"} rozpoczęte na e-kancelaria.app nie zostało dokończone.</p>
<p><strong>Dobra wiadomość:</strong> odpowiedzi są zapisane — wystarczy kilka minut, żeby dokończyć zgłoszenie i otrzymać analizę.</p>
<p>Jeśli coś było niejasne lub masz pytania:</p>
<ul style="margin:8px 0 16px;padding-left:20px;">
  <li>Napisz: <a href="mailto:support@e-kancelaria.app" style="color:${BRAND_PRIMARY};">support@e-kancelaria.app</a></li>
  <li>Odpowiemy na pytania o pakiety i przebieg analizy</li>
</ul>`,
      ctaLabel: "Dokończ zgłoszenie",
      ctaHref: resumeUrl,
      footerNote: "Otrzymujesz tę wiadomość, bo ten adres został podany w formularzu zgłoszenia. To jednorazowe przypomnienie — nie wyślemy kolejnych bez Twojej aktywności.",
    }),
  };
}

// ─── NEWSLETTER ────────────────────────────────────────────────────────

export function templateNewsletterWelcome(email: string, unsubscribeUrl: string): { subject: string; html: string } {
  return {
    subject: "Witamy w newsletterze e-kancelaria.app",
    html: layout({
      preheader: "Czego się spodziewać i jak się wypisać.",
      title: "Dzięki, że jesteś z nami",
      body: `<p>Adres ${email} został zapisany do newslettera e-kancelaria.app.</p>
<p>Będziemy pisać rzadko i tylko wtedy, gdy mamy coś konkretnego: nowy poradnik na e-kancelaria.app albo zmianę w prawie, która dotyczy spraw obsługiwanych na platformie.</p>
<p>Bez spamu i bez reklam cudzych produktów. Wypisać się można jednym kliknięciem z każdej wiadomości.</p>`,
      footerNote: `Nie chcesz newslettera? <a href="${unsubscribeUrl}" style="color:${BRAND_PRIMARY};">Wypisz się tutaj</a>.`,
    }),
  };
}
