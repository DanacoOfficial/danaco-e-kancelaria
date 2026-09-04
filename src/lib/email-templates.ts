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

export function templateWynikGotowy(email: string, link: string): { subject: string; html: string } {
  return {
    subject: "Twoja analiza jest gotowa — e-kancelaria.app",
    html: layout({
      preheader: "Wynik analizy czeka na Ciebie.",
      title: "Analiza gotowa",
      body: `<p>Zakończyliśmy analizę Twojej sprawy. Wynik znajdziesz pod poniższym odsyłaczem — jest dostępny także po zalogowaniu w sekcji „Moje sprawy”.</p>
<p style="font-size:13px;color:${TEXT_MUTED};">Odsyłacz otwiera wynik bez logowania, dlatego nie przekazuj go dalej. Wiadomość wysłana na adres ${email}.</p>`,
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
<p style="font-size:13px;color:${TEXT_MUTED};">Jeśli nie prosiłeś o zmianę, zignoruj tę wiadomość — adres konta pozostanie bez zmian.</p>`,
      ctaLabel: "Potwierdzam nowy adres",
      ctaHref: link,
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

// ─── LOYALTY TRIGGERS ──────────────────────────────────────────────────

export function templateLoyalty50Ready(email: string, dashboardUrl: string): { subject: string; html: string } {
  return {
    subject: "🎁 Odblokowałeś −50% na następną analizę",
    html: layout({
      preheader: "Twoja 5. analiza z rabatem 50%.",
      title: "Odblokowałeś rabat −50%",
      body: `<p>Dziękujemy za zaufanie, ${email}!</p>
<p>Twoja następna (5.) analiza prawna ma <strong>50% rabat</strong>. Rabat zostanie zastosowany automatycznie przy kolejnym zakupie — nie musisz wpisywać żadnego kodu.</p>
<p>Aktualna cena pakietu Analiza: <strong>99 zł → 49,50 zł</strong>.</p>`,
      ctaLabel: "Złóż kolejną sprawę",
      ctaHref: dashboardUrl,
      footerNote: "Kolejna nagroda: 10. analiza za 0 zł. Postęp widzisz w panelu klienta.",
    }),
  };
}

export function templateLoyalty100Ready(email: string, dashboardUrl: string): { subject: string; html: string } {
  return {
    subject: "🎉 Twoja 10. analiza — kosztuje tylko 1 zł",
    html: layout({
      preheader: "Kolejna analiza za symboliczną złotówkę.",
      title: "10. analiza za 1 zł czeka",
      body: `<p>${email}, jesteś z nami na 10. analizie — należy Ci się nagroda.</p>
<p><strong>Twoja następna sprawa kosztuje 1 zł</strong> — symboliczna złotówka zamiast pełnej ceny pakietu. Zniżka zostanie zastosowana automatycznie przy kolejnym zamówieniu. Bez kodu, bez warunków.</p>`,
      ctaLabel: "Wykorzystaj 10. sprawę za 1 zł",
      ctaHref: dashboardUrl,
      footerNote: "Po wykorzystaniu licznik się zeruje — a po 4 kolejnych zakupach ponownie wchodzisz w rabat −50%.",
    }),
  };
}

// ─── ABANDONMENT RECOVERY ──────────────────────────────────────────────

/**
 * Email wysyłany ~24h po porzuceniu formularza zgłoszenia.
 *
 * Audyt 2026-05-30: brak abandonment recovery zmniejsza konwersję 15-25%.
 * Klienci często porzucają formularz w połowie — przerywa telefon, klient
 * chce się zastanowić, brakuje dokumentów. Bez follow-upa nigdy nie wracają.
 */
export function templateAbandonmentRecovery(
  email: string,
  resumeUrl: string,
  caseLabel?: string,
): { subject: string; html: string } {
  const subjectSuffix = caseLabel ? ` (${caseLabel})` : "";
  return {
    subject: `Wróć do swojego zgłoszenia${subjectSuffix} — masz je w 2 klikach`,
    html: layout({
      preheader: "Zapisaliśmy Twoje odpowiedzi — możesz dokończyć w 2 minuty.",
      title: "Twoje zgłoszenie wciąż czeka",
      body: `<p>Cześć,</p>
<p>Wczoraj rozpocząłeś zgłoszenie sprawy ${caseLabel ? `o ${caseLabel}` : "prawnej"} na e-kancelaria.app, ale nie ukończyłeś procesu.</p>
<p><strong>Dobra wiadomość:</strong> Twoje odpowiedzi są zapisane — wystarczy 2 minuty żeby dokończyć i otrzymać analizę.</p>
<p>Jeśli coś było niejasne lub masz pytania:</p>
<ul style="margin:8px 0 16px;padding-left:20px;">
  <li>Napisz: <a href="mailto:support@e-kancelaria.app" style="color:${BRAND_PRIMARY};">support@e-kancelaria.app</a></li>
  <li>Pomożemy bezpłatnie wybrać pakiet i odpowiedzieć na pytania</li>
</ul>`,
      ctaLabel: "Dokończ zgłoszenie",
      ctaHref: resumeUrl,
      footerNote: "Otrzymujesz ten email bo podałeś go w formularzu zgłoszenia. To jednorazowe przypomnienie — nie wyślemy kolejnych bez Twojej aktywności.",
    }),
  };
}

// ─── NEWSLETTER ────────────────────────────────────────────────────────

export function templateNewsletterWelcome(email: string, unsubscribeUrl: string): { subject: string; html: string } {
  return {
    subject: "Witamy w newsletterze e-kancelaria.app",
    html: layout({
      preheader: "Co dostaniesz w newsletterze i jak się wypisać.",
      title: "Dzięki, że jesteś z nami",
      body: `<p>Dołączyłeś do newslettera e-kancelaria.app (${email}).</p>
<p>Co tydzień dostaniesz:</p>
<ul style="margin:8px 0 16px;padding-left:20px;">
  <li>1 praktyczny poradnik prawny (np. "Jak nie dać się firmie windykacyjnej")</li>
  <li>Aktualności prawne dotyczące Twojego portfela</li>
  <li>Okazjonalne zniżki na analizy prawne</li>
</ul>
<p>Bez spamu. Bez reklam produktów których nie używamy. Wypisz się jednym klikiem z dowolnego emaila.</p>`,
      footerNote: `Nie chcesz newslettera? <a href="${unsubscribeUrl}" style="color:${BRAND_PRIMARY};">Wypisz się tutaj</a>.`,
    }),
  };
}
